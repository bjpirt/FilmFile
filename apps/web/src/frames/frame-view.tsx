import type { ApiClient } from '@filmfile/contracts/client';
import type { Frame, Roll } from '@filmfile/contracts/rolls';
import { useEffect, useRef, useState } from 'react';
import { BinIcon } from '../bin-icon.tsx';
import { EyeIcon } from '../eye-icon.tsx';
import { ExportDialog } from '../exports/export-dialog.tsx';
import { MenuButton } from '../menu-button.tsx';
import { FrameMarks, ratingText, scanStatus } from '../rolls/frame-marks.tsx';
import { shownVersion } from '../rolls/shown-version.ts';
import { Thumbnail } from '../rolls/thumbnail.tsx';
import { Link, navigate } from '../routing.tsx';
import { ScanIcon } from '../scan-icon.tsx';
import {
  rememberDetailsOpen,
  rememberedDetailsOpen,
} from './details-preference.ts';
import { FrameDetails } from './frame-details.tsx';
import { useSaveFrame, type VersionKind } from './use-save-frame.ts';

const versionKinds: readonly VersionKind[] = ['scan', 'raw-scan', 'final'];

/** A frame in the collection being stepped through, with the roll it's on. */
export interface CollectionFrame {
  readonly roll: Roll;
  readonly frame: Frame;
}

function filmstripLabel(
  item: CollectionFrame,
  labelOf: (frame: CollectionFrame) => string,
): string {
  const labels = [labelOf(item)];
  if (item.frame.rating !== null) {
    labels.push(ratingText(item.frame.rating).toLowerCase());
  }
  const scan = scanStatus(item.frame);
  if (scan !== undefined) {
    labels.push(scan);
  }
  return labels.join(', ');
}

/** Whether a key press was meant for a field rather than for the frame view. */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/** A curved arrow, turning one way or the other. */
function TurnIcon({ clockwise }: { readonly clockwise: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* The clockwise arrow is the anticlockwise one, mirrored. */}
      <g transform={clockwise ? 'translate(24 0) scale(-1 1)' : undefined}>
        <path d="M4 12a8 8 0 1 0 2.5-5.8" />
        <path d="M4 3v5h5" />
      </g>
    </svg>
  );
}

/** An arrow leaving a tray, for taking the frame out as a file. */
function ExportIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}

/** A version's file name, as it was added: 12340001.jpg, edit-2.png. */
function fileNameOf(version: CollectionFrame['frame']['versions'][number]) {
  return version.fileName;
}

/** The files the picker offers for a kind: raw scans take ARWs and TIFFs too (U20). */
function acceptFor(kind: VersionKind): string {
  const web = 'image/jpeg,image/png,image/webp';
  return kind === 'raw-scan' ? `${web},image/tiff,.tif,.tiff,.arw` : web;
}

const kindNames: Readonly<Record<VersionKind, string>> = {
  scan: 'Scan',
  'raw-scan': 'Raw scan',
  final: 'Final',
};

/** A version's size in megapixels, as its label says it: "6.3 MP". */
function megapixels(version: {
  readonly width: number;
  readonly height: number;
}) {
  const mp = (version.width * version.height) / 1_000_000;
  return mp < 0.1 ? 'under 0.1 MP' : `${mp.toFixed(1)} MP`;
}

/** Adds an image to the frame as another version (U34), as the kind chosen (U64): a "+" menu. */
function AddVersionMenu({
  add,
  className,
}: {
  readonly add: (kind: VersionKind) => void;
  readonly className: string;
}) {
  return (
    <MenuButton
      label="Add a version"
      className={className}
      icon={
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      }
      items={[
        {
          label: 'Add scan…',
          select: () => {
            add('scan');
          },
        },
        {
          label: 'Add raw scan…',
          select: () => {
            add('raw-scan');
          },
        },
        {
          label: 'Add final…',
          select: () => {
            add('final');
          },
        },
      ]}
    />
  );
}

/** Shows and hides the frame's details: an "i" in a circle, named for what it will do. */
function DetailsToggle({
  open,
  toggle,
}: {
  readonly open: boolean;
  readonly toggle: () => void;
}) {
  const label = open ? 'Hide details' : 'Show details';
  return (
    <button
      type="button"
      className="icon-button details-toggle"
      aria-label={label}
      title={label}
      aria-expanded={open}
      aria-controls="frame-details"
      onClick={toggle}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="11" x2="12" y2="16.5" />
        <circle cx="12" cy="7.75" r="0.6" fill="currentColor" />
      </svg>
    </button>
  );
}

/**
 * One frame, large, with a filmstrip of the collection it was opened from
 * (a roll, or an event's frames) to step through: by the arrows on screen,
 * the ← and → keys, or a click on the filmstrip. Esc goes back, and the 1 to
 * 5 keys rate the frame, 0 clearing its rating (D39).
 */
export function FrameView({
  api,
  frames,
  current,
  back,
  addressOf,
  labelOf,
}: {
  readonly api: ApiClient;
  readonly frames: readonly CollectionFrame[];
  /** The index of the frame shown. */
  readonly current: number;
  /** Where the frame was opened from, to go back to. */
  readonly back: { readonly to: string; readonly label: string };
  /** A frame's own address in this collection. */
  readonly addressOf: (frame: CollectionFrame) => string;
  /** A frame as the filmstrip names it, e.g. "Frame 12". */
  readonly labelOf: (frame: CollectionFrame) => string;
}) {
  const shown = frames[current];
  const previous = frames[current - 1];
  const next = frames[current + 1];
  const currentInStrip = useRef<HTMLLIElement>(null);
  const [detailsOpen, setDetailsOpen] = useState(rememberedDetailsOpen);
  const {
    save,
    hide,
    turnBy,
    changeKind,
    remove,
    addVersion,
    deleteVersion,
    chooseShown,
    problem,
  } = useSaveFrame(api, shown);
  const chooseVersion = useRef<HTMLInputElement>(null);
  // The kind chosen from the "+", for the file picked next (U64).
  const addingAs = useRef<VersionKind>('scan');

  /** Opens the file picker for a version of the kind chosen, offering the files that kind takes. */
  function pickVersion(kind: VersionKind) {
    addingAs.current = kind;
    const picker = chooseVersion.current;
    if (picker !== null) {
      picker.accept = acceptFor(kind);
      picker.click();
    }
  }
  const [viewing, setViewing] = useState<
    { readonly frameId: string; readonly versionId: string } | undefined
  >(undefined);
  // The version looked at here, for this frame only: the one shown everywhere
  // until another is clicked in the versions column (U61). It's the one turned.
  const inView =
    shown === undefined
      ? undefined
      : (shown.frame.versions.find(
          (version) =>
            viewing?.frameId === shown.frame.id &&
            version.id === viewing.versionId,
        ) ?? shownVersion(shown.frame));
  const turning = inView;

  /** Turns the version in view a quarter turn: 90 clockwise, -90 anticlockwise. */
  function rotateBy(degrees: 90 | -90) {
    if (turning !== undefined) {
      void turnBy(turning.id, degrees);
    }
  }
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [exporting, setExporting] = useState(false);
  // The version being asked about, "Delete this version?" (U28b).
  const [confirmingVersion, setConfirmingVersion] = useState<
    string | undefined
  >(undefined);

  /** Deletes the frame shown, then shows the next, the previous, or where it was opened from. */
  function deleteShown() {
    const after = next ?? previous;
    void remove(() => {
      navigate(after === undefined ? back.to : addressOf(after), {
        replace: true,
      });
    });
  }

  /** Hides the frame shown and moves on to the next frame that isn't hidden, the previous, or where it was opened from; unhides one that's hidden, staying on it. */
  function toggleHidden() {
    if (shown?.frame.hidden === true) {
      void save({ hidden: false });
      return;
    }
    const after =
      frames.slice(current + 1).find(({ frame }) => !frame.hidden) ??
      frames
        .slice(0, current)
        .reverse()
        .find(({ frame }) => !frame.hidden);
    void hide(() => {
      navigate(after === undefined ? back.to : addressOf(after), {
        replace: true,
      });
    });
  }

  useEffect(() => {
    // happy-dom, which the page tests run in, has no scrollIntoView, though
    // its types say every element does.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    currentInStrip.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'center',
    });
  }, [current]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        // Something open over the page, like the sync panel, has had the key.
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        typing(event.target)
      ) {
        return;
      }
      if (exporting) {
        // The dialog has the keys: Esc closes it, rather than leaving the frame view.
        if (event.key === 'Escape') {
          setExporting(false);
          event.preventDefault();
        }
        return;
      }
      if (confirmingDelete || confirmingVersion !== undefined) {
        // Esc answers the question, rather than leaving the frame view.
        if (event.key === 'Escape') {
          setConfirmingDelete(false);
          setConfirmingVersion(undefined);
          event.preventDefault();
        }
        return;
      }
      // Stepping replaces the address, so Back still leaves the frame view.
      if (event.key === 'ArrowLeft' && previous !== undefined) {
        navigate(addressOf(previous), { replace: true });
      } else if (event.key === 'ArrowRight' && next !== undefined) {
        navigate(addressOf(next), { replace: true });
      } else if (event.key === 'Escape') {
        navigate(back.to);
      } else if (/^[0-5]$/.test(event.key)) {
        void save({ rating: event.key === '0' ? null : Number(event.key) });
      } else if (event.key.toLowerCase() === 'h') {
        toggleHidden();
      } else if (event.key.toLowerCase() === 'r') {
        // R turns clockwise, Shift-R anticlockwise, as the buttons do; Shift
        // (not the letter's case) says which, so Caps Lock doesn't flip it.
        rotateBy(event.shiftKey ? -90 : 90);
      } else {
        return;
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [
    previous,
    next,
    back.to,
    addressOf,
    save,
    rotateBy,
    toggleHidden,
    confirmingDelete,
    confirmingVersion,
    exporting,
  ]);

  if (shown === undefined) {
    return (
      <p>
        There is no such frame. <Link to={back.to}>{back.label}</Link>
      </p>
    );
  }

  const manyVersions = shown.frame.versions.length > 1;
  const everywhere = shownVersion(shown.frame);
  const isScanned = scanStatus(shown.frame) === 'Scanned';
  const scanToggleLabel = shown.frame.toScan
    ? 'Marked to scan'
    : 'Mark to scan';

  return (
    <section className="frame-view">
      <div className="frame-view-bar">
        <Link to={back.to} className="breadcrumb">
          {back.label}
        </Link>
        <span className="breadcrumb-separator" aria-hidden="true">
          /
        </span>
        <h1>Frame {shown.frame.number ?? 'with no number'}</h1>
        {shown.frame.hidden && <span className="muted">Hidden</span>}
        {shown.frame.rating !== null && (
          <span
            className="rating"
            aria-label={`Rated ${String(shown.frame.rating)} of 5`}
          >
            {'★'.repeat(shown.frame.rating)}
          </span>
        )}
        <span className="muted">
          {current + 1} of {frames.length}
        </span>
        <span className="frame-view-actions">
          <button
            type="button"
            className={
              shown.frame.toScan
                ? 'icon-button scan-mark-button marked'
                : 'icon-button scan-mark-button'
            }
            aria-label={scanToggleLabel}
            title={scanToggleLabel}
            aria-pressed={shown.frame.toScan}
            onClick={() => {
              void save({ toScan: !shown.frame.toScan });
            }}
          >
            <ScanIcon scanned={isScanned} size={20} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Export"
            title="Export"
            aria-expanded={exporting}
            onClick={() => {
              setExporting(!exporting);
            }}
          >
            <ExportIcon />
          </button>
          {/* At the foot of the versions column once there's more than one (U61). */}
          {!manyVersions && (
            <AddVersionMenu add={pickVersion} className="add-version" />
          )}
          <input
            ref={chooseVersion}
            type="file"
            aria-label="Image to add as a version"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file !== undefined) {
                void addVersion(file, addingAs.current);
              }
            }}
          />
          {turning !== undefined && (
            <>
              <button
                type="button"
                className="icon-button"
                aria-label="Rotate anticlockwise"
                title="Rotate anticlockwise (Shift+R)"
                onClick={() => {
                  rotateBy(-90);
                }}
              >
                <TurnIcon clockwise={false} />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Rotate clockwise"
                title="Rotate clockwise (R)"
                onClick={() => {
                  rotateBy(90);
                }}
              >
                <TurnIcon clockwise />
              </button>
            </>
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={shown.frame.hidden ? 'Unhide frame' : 'Hide frame'}
            title={`${shown.frame.hidden ? 'Unhide frame' : 'Hide frame'} (H)`}
            onClick={toggleHidden}
          >
            <EyeIcon size={20} closed={shown.frame.hidden} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Delete frame"
            title="Delete frame"
            onClick={() => {
              setConfirmingDelete(true);
            }}
          >
            <BinIcon size={20} />
          </button>
          <DetailsToggle
            open={detailsOpen}
            toggle={() => {
              rememberDetailsOpen(!detailsOpen);
              setDetailsOpen(!detailsOpen);
            }}
          />
        </span>
      </div>
      {exporting && (
        <ExportDialog
          // A new frame, a new dialog, so it starts from the choices last made.
          key={shown.frame.id}
          api={api}
          items={[shown]}
          single
          close={() => {
            setExporting(false);
          }}
        />
      )}
      {shown.frame.title !== null && (
        <p className="frame-title">{shown.frame.title}</p>
      )}

      <div
        className={
          detailsOpen ? 'frame-view-body with-details' : 'frame-view-body'
        }
      >
        <div className="frame-view-stage">
          {manyVersions && (
            <div role="group" aria-label="Versions" className="versions-column">
              {shown.frame.versions.map((version, i) => {
                const name = fileNameOf(version);
                // What's shown everywhere once this one goes: the next, or the one before.
                const instead = shown.frame.versions[i === 0 ? 1 : 0];
                return (
                  <div key={version.id} className="version-item">
                    {confirmingVersion === version.id ? (
                      // In the thumbnail's place: the column's too narrow to cover it.
                      <div
                        role="alertdialog"
                        aria-label={`Delete ${name}`}
                        className="confirm-version"
                      >
                        <p className="confirm-question">
                          Delete this version?
                          {version.id === everywhere?.id &&
                            instead !== undefined &&
                            ` ${fileNameOf(instead)} will be shown instead.`}
                        </p>
                        <div className="confirm-actions">
                          <button
                            type="button"
                            className="danger"
                            onClick={() => {
                              setConfirmingVersion(undefined);
                              void deleteVersion(version.id, () => {
                                setViewing(undefined);
                              });
                            }}
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            autoFocus
                            onClick={() => {
                              setConfirmingVersion(undefined);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="version-thumb"
                          aria-label={`Show ${name}`}
                          aria-pressed={version.id === inView?.id}
                          onClick={() => {
                            setViewing({
                              frameId: shown.frame.id,
                              versionId: version.id,
                            });
                          }}
                        >
                          <Thumbnail
                            rollId={shown.roll.id}
                            frame={shown.frame}
                            version={version}
                            decorative
                          />
                          <span className="version-kind">
                            {kindNames[version.kind]} · {megapixels(version)}
                          </span>
                          <span className="version-name">{name}</span>
                        </button>
                        <button
                          type="button"
                          className={
                            version.id === everywhere?.id
                              ? 'version-star filled'
                              : 'version-star'
                          }
                          aria-label={
                            version.id === everywhere?.id
                              ? 'Shown everywhere'
                              : 'Show this everywhere'
                          }
                          title={
                            version.id === everywhere?.id
                              ? 'Shown everywhere'
                              : 'Show this everywhere'
                          }
                          aria-disabled={
                            version.id === everywhere?.id ? true : undefined
                          }
                          onClick={() => {
                            if (version.id !== everywhere?.id) {
                              // What's looked at here stays: the star changes what's shown everywhere, not the big image.
                              if (inView !== undefined) {
                                setViewing({
                                  frameId: shown.frame.id,
                                  versionId: inView.id,
                                });
                              }
                              // The first version is "no choice", so it stays the one shown if it's deleted.
                              void chooseShown(i === 0 ? null : version.id);
                            }
                          }}
                        />
                        <MenuButton
                          label={`Options for ${name}`}
                          className="version-menu"
                          icon={
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <circle cx="5" cy="12" r="1.8" />
                              <circle cx="12" cy="12" r="1.8" />
                              <circle cx="19" cy="12" r="1.8" />
                            </svg>
                          }
                          items={[
                            ...versionKinds
                              .filter((kind) => kind !== version.kind)
                              .map((kind) => ({
                                label: `Mark as ${kindNames[kind].toLowerCase()}`,
                                select: () => {
                                  void changeKind(version.id, kind);
                                },
                              })),
                            {
                              label: 'Delete version…',
                              danger: true,
                              setApart: true,
                              select: () => {
                                setConfirmingVersion(version.id);
                              },
                            },
                          ]}
                        />
                      </>
                    )}
                  </div>
                );
              })}
              <AddVersionMenu add={pickVersion} className="version-add" />
            </div>
          )}
          <button
            type="button"
            className="frame-step"
            aria-label="Previous frame"
            disabled={previous === undefined}
            onClick={() => {
              if (previous !== undefined) {
                navigate(addressOf(previous), { replace: true });
              }
            }}
          >
            ‹
          </button>
          <div className="frame-view-image">
            <Thumbnail
              rollId={shown.roll.id}
              frame={shown.frame}
              size="large"
              {...(inView === undefined ? {} : { version: inView })}
            />
            {confirmingDelete && (
              <div
                role="alertdialog"
                aria-label={`Delete frame ${shown.frame.number ?? 'with no number'}`}
                className="confirm-delete over-frame"
              >
                <p className="confirm-question">Delete this frame?</p>
                <div className="confirm-actions">
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      setConfirmingDelete(false);
                      deleteShown();
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => {
                      setConfirmingDelete(false);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="frame-step"
            aria-label="Next frame"
            disabled={next === undefined}
            onClick={() => {
              if (next !== undefined) {
                navigate(addressOf(next), { replace: true });
              }
            }}
          >
            ›
          </button>
        </div>
        {detailsOpen && (
          <FrameDetails
            // A fresh panel for each frame, so a field's text is that frame's.
            key={shown.frame.id}
            api={api}
            roll={shown.roll}
            frame={shown.frame}
            save={save}
          />
        )}
      </div>
      {problem !== undefined && <p role="alert">{problem}</p>}

      <ol className="filmstrip" aria-label="Filmstrip">
        {frames.map((item, i) => (
          <li
            key={`${item.roll.id}-${item.frame.id}`}
            ref={i === current ? currentInStrip : undefined}
          >
            <div className="frame-picture">
              <Link
                to={addressOf(item)}
                replace
                aria-label={filmstripLabel(item, labelOf)}
                {...(i === current ? { 'aria-current': 'true' } : {})}
              >
                <Thumbnail
                  rollId={item.roll.id}
                  frame={item.frame}
                  decorative
                />
              </Link>
              <FrameMarks frame={item.frame} roll={item.roll} readers={false} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
