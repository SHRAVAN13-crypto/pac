import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IconAlert,
  IconBorder,
  IconContacts,
  IconFlask,
  IconLocate,
  IconLogout,
  IconMessage,
  IconPhone,
  IconShield,
  IconStop,
  IconTrash,
  IconVolumeOff,
  IconVolumeOn,
} from './components/Icons.jsx';
import LoginScreen from './components/LoginScreen.jsx';
import MessageComposerModal from './components/MessageComposerModal.jsx';
import PacMap from './components/PacMap.jsx';
import PhoneNumbersModal from './components/PhoneNumbersModal.jsx';
import {
  isSoundUnlocked,
  startBeepLoop,
  stopBeepLoop,
  unlockSound,
} from './utils/audio.js';
import {
  distanceMeters,
  formatDistance,
  pointOutsideBorder,
  sanitizePhone,
} from './utils/geo.js';
import { requestCurrentLocation } from './utils/location.js';
import { loadState, saveState } from './utils/storage.js';

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [isBeeping, setIsBeeping] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [isEditingBorder, setIsEditingBorder] = useState(false);
  const [draftBorder, setDraftBorder] = useState(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showPhonesModal, setShowPhonesModal] = useState(false);
  const [phonesModalHint, setPhonesModalHint] = useState('');
  const [listFilter, setListFilter] = useState('all'); // 'all' | 'message' | 'alert'
  const [toast, setToast] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [isWatchingLive, setIsWatchingLive] = useState(false);
  const [recenterTrigger, setRecenterTrigger] = useState(0);

  const toastTimerRef = useRef(null);
  const watchIdRef = useRef(null);
  const wasOutsideRef = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Persist every state change to localStorage.
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Cleanup timers, audio loop, and geolocation watch on unmount.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      stopBeepLoop();
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Distance from child to border center (only meaningful when border is set).
  const borderDistance = useMemo(() => {
    if (!state.border) return null;
    return distanceMeters(state.childLocation, state.border.center);
  }, [state.border, state.childLocation]);

  const isOutsideBorder = useMemo(() => {
    if (!state.border || borderDistance === null) return false;
    return borderDistance > state.border.radiusMeters;
  }, [state.border, borderDistance]);

  // Keep ref in sync so live watchPosition only fires alerts on a fresh crossing.
  useEffect(() => {
    if (!state.border) {
      wasOutsideRef.current = false;
      return;
    }
    wasOutsideRef.current = isOutsideBorder;
  }, [state.border, isOutsideBorder]);

  const triggerBorderAlert = useCallback(
    (location, border, sourceLabel = 'outside safe border') => {
      if (!border) return;
      const dist = distanceMeters(location, border.center);
      const createdAt = new Date().toISOString();
      const alertObj = {
        id: makeId('alert'),
        type: 'alert',
        message: `Child crossed outside the safe border (${formatDistance(dist)} from center, limit ${formatDistance(border.radiusMeters)}).`,
        distanceMeters: dist,
        radiusMeters: border.radiusMeters,
        sourceLabel,
        createdAt,
      };

      setState((prev) => {
        if (!prev.border) return prev;
        return {
          ...prev,
          activeAlert: alertObj,
          events: [alertObj, ...prev.events].slice(0, 100),
        };
      });

      if (state.soundEnabled || isSoundUnlocked()) {
        startBeepLoop((played) => {
          if (played) setSoundReady(true);
        });
        setIsBeeping(true);
      } else {
        setIsBeeping(false);
      }

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('Pac Alert', { body: alertObj.message });
        } catch {
          // Ignore notification errors in restricted contexts.
        }
      }
    },
    [state.soundEnabled]
  );

  // Stop beep if border is removed or activeAlert cleared.
  useEffect(() => {
    if (!state.border || !state.activeAlert) {
      stopBeepLoop();
      setIsBeeping(false);
    }
  }, [state.border, state.activeAlert]);

  const handleStopBeep = useCallback(() => {
    stopBeepLoop();
    setIsBeeping(false);
    showToast('Beep stopped.');
  }, [showToast]);

  const handleDismissBanner = useCallback(() => {
    stopBeepLoop();
    setIsBeeping(false);
    setState((prev) => ({ ...prev, activeAlert: null }));
  }, []);

  const handleTurnOnSound = useCallback(async () => {
    const ok = await unlockSound();
    setSoundReady(ok);
    setState((prev) => ({ ...prev, soundEnabled: true }));
    if (ok) {
      showToast('Alert sound is on.');
      if (state.border && state.activeAlert) {
        startBeepLoop();
        setIsBeeping(true);
      }
    } else {
      showToast('Sound is unavailable in this browser.');
    }
  }, [showToast, state.border, state.activeAlert]);

  // Apply a new child location and check optional border crossing.
  const applyChildLocation = useCallback(
    (nextLocation, { forceAlertIfOutside = false, sourceLabel = 'location update' } = {}) => {
      setState((prev) => {
        const next = { ...prev, childLocation: nextLocation };
        return next;
      });

      if (state.border) {
        const dist = distanceMeters(nextLocation, state.border.center);
        const nowOutside = dist > state.border.radiusMeters;
        if (nowOutside && (forceAlertIfOutside || !wasOutsideRef.current)) {
          wasOutsideRef.current = true;
          // Trigger alert after updating location state.
          triggerBorderAlert(nextLocation, state.border, sourceLabel);
        } else if (!nowOutside) {
          wasOutsideRef.current = false;
        }
      }
    },
    [state.border, triggerBorderAlert]
  );

  // Stop geolocation watch when logging out.
  const stopLiveWatch = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsWatchingLive(false);
  }, []);

  const startLiveWatch = useCallback(() => {
    if (!navigator.geolocation || watchIdRef.current !== null) return;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLoc = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 15),
          updatedAt: new Date().toISOString(),
          source: 'gps',
        };
        applyChildLocation(nextLoc, { sourceLabel: 'GPS' });
      },
      () => {
        stopLiveWatch();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
    watchIdRef.current = id;
    setIsWatchingLive(true);
  }, [applyChildLocation, stopLiveWatch]);

  const handleShareLocation = useCallback(async () => {
    setIsLocating(true);
    try {
      const nextLoc = await requestCurrentLocation();
      setIsLocating(false);
      applyChildLocation(nextLoc, { sourceLabel: 'GPS' });
      setRecenterTrigger((n) => n + 1);
      startLiveWatch();
      showToast('Moved to your current location.');
    } catch (err) {
      setIsLocating(false);
      if (err && err.code === 1) {
        showToast('Please allow location access to find your current location.');
      } else if (err && err.code === 0) {
        showToast('GPS is not supported on this device.');
      } else {
        showToast('Could not read GPS right now. Check location is turned on.');
      }
    }
  }, [applyChildLocation, showToast, startLiveWatch]);

  const handleSimulateCrossing = useCallback(() => {
    if (!state.border) return;
    const outsidePoint = pointOutsideBorder(state.border);
    setState((prev) => ({
      ...prev,
      childLocation: outsidePoint,
    }));
    wasOutsideRef.current = true;
    triggerBorderAlert(outsidePoint, state.border, 'simulated crossing');
    showToast('Simulated crossing outside border.');
  }, [state.border, triggerBorderAlert, showToast]);

  const handleStartEditBorder = useCallback(() => {
    const initial = state.border
      ? {
          center: { ...state.border.center },
          radiusMeters: state.border.radiusMeters,
        }
      : {
          center: {
            lat: state.childLocation.lat,
            lng: state.childLocation.lng,
          },
          radiusMeters: 250,
        };
    setDraftBorder(initial);
    setIsEditingBorder(true);
  }, [state.border, state.childLocation]);

  const handleSaveBorder = useCallback(() => {
    if (!draftBorder) return;
    const nextBorder = {
      center: {
        lat: Number(draftBorder.center.lat.toFixed(6)),
        lng: Number(draftBorder.center.lng.toFixed(6)),
      },
      radiusMeters: Math.round(draftBorder.radiusMeters),
    };
    const dist = distanceMeters(state.childLocation, nextBorder.center);
    const outside = dist > nextBorder.radiusMeters;
    wasOutsideRef.current = outside;

    setState((prev) => ({
      ...prev,
      border: nextBorder,
      activeAlert: outside ? prev.activeAlert : null,
    }));
    setIsEditingBorder(false);
    setDraftBorder(null);
    showToast(
      `Border saved (${formatDistance(nextBorder.radiusMeters)} radius).`
    );
  }, [draftBorder, showToast, state.childLocation]);

  const handleCancelEditBorder = useCallback(() => {
    setIsEditingBorder(false);
    setDraftBorder(null);
  }, []);

  const handleRemoveBorder = useCallback(() => {
    stopBeepLoop();
    setIsBeeping(false);
    setIsEditingBorder(false);
    setDraftBorder(null);
    wasOutsideRef.current = false;
    setState((prev) => ({
      ...prev,
      border: null,
      activeAlert: null,
    }));
    showToast('Border removed. Alerts are now off.');
  }, [showToast]);

  const handleSendMessage = useCallback(
    (text) => {
      const msgEvent = {
        id: makeId('msg'),
        type: 'message',
        message: text,
        createdAt: new Date().toISOString(),
        location: {
          lat: state.childLocation.lat,
          lng: state.childLocation.lng,
        },
      };
      setState((prev) => ({
        ...prev,
        events: [msgEvent, ...prev.events].slice(0, 100),
      }));
      setShowMessageModal(false);
      showToast('Message sent to parent.');
    },
    [showToast, state.childLocation]
  );

  const openDialer = useCallback(
    (targetRole) => {
      const raw =
        targetRole === 'child' ? state.childPhone : state.parentPhone;
      const cleaned = sanitizePhone(raw);
      if (!cleaned) {
        setPhonesModalHint(
          targetRole === 'child'
            ? 'Save a child phone number to use Call Child.'
            : 'Save a parent phone number to use Call Parent.'
        );
        setShowPhonesModal(true);
        return;
      }
      window.location.href = `tel:${cleaned}`;
    },
    [state.childPhone, state.parentPhone]
  );

  const handleLogin = useCallback((phone) => {
    setState((prev) => ({
      ...prev,
      loggedInPhone: phone,
      parentPhone: prev.parentPhone || phone,
    }));
  }, []);

  const handleLogout = useCallback(() => {
    stopBeepLoop();
    stopLiveWatch();
    setIsBeeping(false);
    setIsEditingBorder(false);
    setDraftBorder(null);
    setState((prev) => ({
      ...prev,
      loggedInPhone: null,
    }));
  }, [stopLiveWatch]);

  const handleSavePhones = useCallback(
    ({ parentPhone, childPhone }) => {
      setState((prev) => ({
        ...prev,
        parentPhone,
        childPhone,
      }));
      setShowPhonesModal(false);
      setPhonesModalHint('');
      showToast('Phone numbers saved.');
    },
    [showToast]
  );

  const filteredEvents = useMemo(() => {
    if (listFilter === 'all') return state.events;
    return state.events.filter((ev) => ev.type === listFilter);
  }, [state.events, listFilter]);

  const messageCount = useMemo(
    () => state.events.filter((ev) => ev.type === 'message').length,
    [state.events]
  );
  const alertCount = useMemo(
    () => state.events.filter((ev) => ev.type === 'alert').length,
    [state.events]
  );

  if (!state.loggedInPhone) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const isParent = state.view === 'parent';
  const showAlertBanner = Boolean(state.border && state.activeAlert);

  return (
    <div className="app-viewport">
      <div className="app-shell">
        {/* 1. Header with "Pac" and Parent/Child switch */}
        <header className="pac-header">
          <div className="brand-group">
            <span className="brand-dot" aria-hidden="true">
              <IconShield width={15} height={15} />
            </span>
            <span className="brand-name">Pac</span>
          </div>

          <div className="role-switch" role="tablist" aria-label="View switch">
            <button
              type="button"
              role="tab"
              aria-selected={isParent}
              className={`role-tab ${isParent ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, view: 'parent' }))}
            >
              Parent
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isParent}
              className={`role-tab ${!isParent ? 'is-active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, view: 'child' }))}
            >
              Child
            </button>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setPhonesModalHint('');
                setShowPhonesModal(true);
              }}
              title="Phone numbers"
              aria-label="Edit phone numbers"
            >
              <IconContacts width={17} height={17} />
            </button>
            <button
              type="button"
              className="icon-btn logout-btn"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <IconLogout width={16} height={16} />
              <span className="logout-text">Logout</span>
            </button>
          </div>
        </header>

        {/* 2. Alert banner (hidden until an alert) */}
        {showAlertBanner && (
          <section className="alert-banner" role="alert" aria-live="assertive">
            <div className="alert-banner-top">
              <div className="alert-icon-wrap">
                <IconAlert width={18} height={18} />
              </div>
              <div className="alert-banner-copy">
                <strong>Safe Border Alert</strong>
                <p>{state.activeAlert.message}</p>
                {!soundReady && !isBeeping && (
                  <span className="alert-sound-hint">
                    Tap &ldquo;Turn On Sound&rdquo; to hear beep alerts.
                  </span>
                )}
              </div>
              <button
                type="button"
                className="alert-dismiss"
                onClick={handleDismissBanner}
                aria-label="Dismiss alert"
              >
                &times;
              </button>
            </div>
            <div className="alert-banner-actions">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => openDialer('child')}
              >
                <IconPhone width={15} height={15} />
                Call Child
              </button>
              {isBeeping && (
                <button
                  type="button"
                  className="btn btn-surface btn-sm"
                  onClick={handleStopBeep}
                >
                  <IconStop width={13} height={13} />
                  Stop Beep
                </button>
              )}
            </div>
          </section>
        )}

        {/* 3. Map (border shown only if set) */}
        <section className="map-section">
          {!isParent && (
            <div className="sharing-banner" role="status">
              <span className="sharing-dot" aria-hidden="true" />
              <span>Your location is being shared</span>
            </div>
          )}

          <div className="map-frame">
            <PacMap
              childLocation={state.childLocation}
              border={state.border}
              draftBorder={draftBorder}
              isEditingBorder={isEditingBorder}
              isOutsideBorder={isOutsideBorder}
              recenterTrigger={recenterTrigger}
              onPickBorderCenter={(coords) => {
                setDraftBorder((prev) =>
                  prev ? { ...prev, center: coords } : prev
                );
              }}
            />

            <button
              type="button"
              className="map-locate-btn"
              onClick={handleShareLocation}
              disabled={isLocating}
              title="Search my current location"
              aria-label="Search my current location"
            >
              <IconLocate width={16} height={16} />
              <span>{isLocating ? 'Locating...' : 'Search Location'}</span>
            </button>

            <div className="map-status-chip">
              {state.border ? (
                <span className={isOutsideBorder ? 'pill-alert' : 'pill-safe'}>
                  {isOutsideBorder
                    ? `Outside border · ${formatDistance(borderDistance)}`
                    : `Inside border · ${formatDistance(state.border.radiusMeters)}`}
                </span>
              ) : (
                <span className="pill-neutral">No border set</span>
              )}
            </div>

            {isEditingBorder && (
              <div className="map-edit-tip">Tap map to move border center</div>
            )}
          </div>

          <div className="map-meta-row">
            <span>
              {state.childLocation.lat.toFixed(4)},{' '}
              {state.childLocation.lng.toFixed(4)}
              {state.childLocation.source === 'gps'
                ? ' · Live GPS'
                : state.childLocation.source === 'simulated'
                ? ' · Simulated'
                : ' · Default demo point'}
            </span>
            <span>
              {isWatchingLive
                ? 'Tracking open'
                : `Updated ${formatTime(state.childLocation.updatedAt)}`}
            </span>
          </div>

          {isEditingBorder && draftBorder && (
            <div className="border-editor">
              <div className="border-editor-header">
                <strong>
                  {state.border ? 'Change safe border' : 'Set safe border'}
                </strong>
                <span className="radius-badge">
                  {formatDistance(draftBorder.radiusMeters)}
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={2000}
                step={25}
                value={draftBorder.radiusMeters}
                onChange={(e) =>
                  setDraftBorder((prev) => ({
                    ...prev,
                    radiusMeters: Number(e.target.value),
                  }))
                }
                className="radius-slider"
                aria-label="Border radius in meters"
              />
              <div className="border-editor-scale">
                <span>50 m</span>
                <span>2 km</span>
              </div>
              <div className="border-editor-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setDraftBorder((prev) => ({
                      ...prev,
                      center: {
                        lat: state.childLocation.lat,
                        lng: state.childLocation.lng,
                      },
                    }))
                  }
                >
                  Center on Child
                </button>
                <div className="editor-right-btns">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleCancelEditBorder}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSaveBorder}
                  >
                    Save Border
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 4. Buttons for the current view */}
        <section className="controls-section">
          {isParent ? (
            <div className="button-grid parent-grid">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStartEditBorder}
              >
                <IconBorder width={16} height={16} />
                Set Border
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleRemoveBorder}
                disabled={!state.border}
              >
                <IconTrash width={16} height={16} />
                Remove Border
              </button>
              <button
                type="button"
                className={`btn ${state.soundEnabled && soundReady ? 'btn-tinted' : 'btn-outline'}`}
                onClick={handleTurnOnSound}
              >
                {state.soundEnabled && soundReady ? (
                  <IconVolumeOn width={16} height={16} />
                ) : (
                  <IconVolumeOff width={16} height={16} />
                )}
                Turn On Sound
              </button>
              <button
                type="button"
                className={`btn ${isBeeping ? 'btn-danger-outline' : 'btn-outline'}`}
                onClick={handleStopBeep}
                disabled={!isBeeping}
              >
                <IconStop width={14} height={14} />
                Stop Beep
              </button>
              <button
                type="button"
                className="btn btn-call span-2"
                onClick={() => openDialer('child')}
              >
                <IconPhone width={16} height={16} />
                Call Child
                {state.childPhone && (
                  <span className="btn-sub">{state.childPhone}</span>
                )}
              </button>
            </div>
          ) : (
            <div className="button-grid child-grid">
              <button
                type="button"
                className="btn btn-primary span-2"
                onClick={handleShareLocation}
                disabled={isLocating}
              >
                <IconLocate width={16} height={16} />
                {isLocating ? 'Getting Location...' : 'Share Location'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowMessageModal(true)}
              >
                <IconMessage width={16} height={16} />
                Send Message
              </button>
              <button
                type="button"
                className="btn btn-call"
                onClick={() => openDialer('parent')}
              >
                <IconPhone width={16} height={16} />
                Call Parent
              </button>
            </div>
          )}

          {/* Testing strip */}
          <div className="testing-strip">
            <button
              type="button"
              className="btn btn-test"
              onClick={handleSimulateCrossing}
              disabled={!state.border}
            >
              <IconFlask width={15} height={15} />
              Simulate Crossing Border
            </button>
            {!state.border && (
              <span className="testing-hint">
                Optional: set a border to enable crossing alerts.
              </span>
            )}
          </div>
        </section>

        {/* 5. Messages and alerts list */}
        <section className="feed-section">
          <div className="feed-header">
            <h2>Messages &amp; Alerts</h2>
            <div className="filter-pills">
              <button
                type="button"
                className={`pill-btn ${listFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setListFilter('all')}
              >
                All ({state.events.length})
              </button>
              <button
                type="button"
                className={`pill-btn ${listFilter === 'message' ? 'is-active' : ''}`}
                onClick={() => setListFilter('message')}
              >
                Messages ({messageCount})
              </button>
              <button
                type="button"
                className={`pill-btn ${listFilter === 'alert' ? 'is-active' : ''}`}
                onClick={() => setListFilter('alert')}
              >
                Alerts ({alertCount})
              </button>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="feed-empty">
              <p>
                {listFilter === 'message'
                  ? 'No messages from the child yet.'
                  : listFilter === 'alert'
                  ? 'No border alerts yet.'
                  : 'No messages or alerts yet. Switch to Child to send a message, or optionally set a border.'}
              </p>
            </div>
          ) : (
            <ul className="feed-list">
              {filteredEvents.map((ev) => (
                <li
                  key={ev.id}
                  className={`feed-item ${ev.type === 'alert' ? 'is-alert' : 'is-message'}`}
                >
                  <div className="feed-item-icon">
                    {ev.type === 'alert' ? (
                      <IconAlert width={16} height={16} />
                    ) : (
                      <IconMessage width={16} height={16} />
                    )}
                  </div>
                  <div className="feed-item-body">
                    <div className="feed-item-top">
                      <span className="feed-item-title">
                        {ev.type === 'alert' ? 'Border Alert' : 'Child Message'}
                      </span>
                      <span className="feed-item-time">
                        {formatTime(ev.createdAt)}
                      </span>
                    </div>
                    <p className="feed-item-text">{ev.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {toast && (
          <div className="pac-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </div>

      {showMessageModal && (
        <MessageComposerModal
          onSend={handleSendMessage}
          onClose={() => setShowMessageModal(false)}
        />
      )}

      {showPhonesModal && (
        <PhoneNumbersModal
          parentPhone={state.parentPhone}
          childPhone={state.childPhone}
          hint={phonesModalHint}
          onSave={handleSavePhones}
          onClose={() => {
            setShowPhonesModal(false);
            setPhonesModalHint('');
          }}
        />
      )}
    </div>
  );
}
