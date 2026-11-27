window.__ModuleLoader__.load({
	id: "@gw/dsh-mimotts",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		let react_dom = require("react-dom");
		let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
		// src/settings.ts
		/**
		* Settings and route vocabulary shared by the Host and browser halves.
		*
		* Both bundles inline this file, so it must stay pure: constants and types
		* only, no Node or DOM APIs. The namespace is the profile entry id the bundle
		* patch inserts (`cordis.patch.yml`), and the route paths are the seam the two
		* halves meet on.
		* @module dsh-mimotts/settings
		*/
		/** Settings namespace: the profile entry id of this plugin's loader row. */
		const MIMOTTS_NAMESPACE = "mimotts";
		/**
		* Key this plugin's configuration card registers under on the Plugins page's
		* `plugins.bundle.config` keyed slot: the bundle's npm package name, which is
		* the keying convention the Plugins page fixes for bundle-owned configuration
		* (the page dispatches with `entryKey: pkg.name`).
		*/
		const MIMOTTS_PACKAGE_KEY = "@gw/dsh-mimotts";
		/** Route prefix owned by this plugin on `ctx.webServer`. */
		const MIMOTTS_API_PREFIX = "/api/mimotts";
		/** `GET` route reporting the resolved engine configuration without secrets. */
		const MIMOTTS_STATUS_PATH = `${MIMOTTS_API_PREFIX}/status`;
		/** `POST` route synthesizing one text into WAV audio. */
		const MIMOTTS_SYNTHESIZE_PATH = `${MIMOTTS_API_PREFIX}/synthesize`;
		/** MiMo platform endpoint base; fixed, not configurable. */
		const DEFAULT_BASE_URL = "https://api.xiaomimimo.com/v1";
		/** MiMo preset-voice / fallback TTS model id; fixed, not configurable. */
		const DEFAULT_MODEL = "mimo-v2.5-tts";
		/** MiMo voice-design model id; used whenever the design mode is active. */
		const VOICE_DESIGN_MODEL = "mimo-v2.5-tts-voicedesign";
		/** MiMo voice-clone model id; used in clone mode. */
		const VOICE_CLONE_MODEL = "mimo-v2.5-tts-voiceclone";
		/** Default synthesis mode: clone first, then design, then preset. */
		const DEFAULT_MODE = "voiceclone";
		/** Preset voice used when no clone sample is configured. */
		const DEFAULT_VOICE = "mimo_default";
		Object.freeze([
			"mimo_default",
			"冰糖",
			"茉莉",
			"苏打",
			"白桦",
			"Mia",
			"Chloe",
			"Milo",
			"Dean"
		]);
		/** Sample sentence the settings page's audition button speaks. */
		const AUDITION_TEXT = "你好，这是 MiMo 语音合成的试听效果。";
		/** Route prefix for persisted speech history (list / create / file). */
		const MIMOTTS_RECORDINGS_PATH = `${MIMOTTS_API_PREFIX}/recordings`;
		/** Route for the hand-saved voice-description library (list / create / delete). */
		const MIMOTTS_VOICES_PATH = `${MIMOTTS_API_PREFIX}/voices`;
		/** Route for the voice-clone reference-audio library. */
		const MIMOTTS_CLONE_SAMPLES_PATH = `${MIMOTTS_API_PREFIX}/clone-samples`;
		/**
		* Response header carrying the new recording identity. Its value is the
		* base64 encoding of `JSON.stringify({ recId, verId })` so it survives the
		* `audio/wav` body that the synthesize route streams back.
		*/
		const MIMOTTS_RECORDING_HEADER = "x-mimotts-recording";
		// src/client/api.ts
		/**
		* Browser → Host calls for speech synthesis.
		*
		* Both halves share their route vocabulary through `src/settings.ts`; the
		* browser sends text and receives WAV bytes, so the MiMo API key never enters
		* the page. Failures arrive as stable codes the UI maps to localized copy.
		* @module dsh-mimotts/client/api
		*/
		/** A synthesize failure carrying the Host's stable code. */
		var TtsClientError = class extends Error {
			code;
			/**
			* @param code - stable failure code; `generic` when the Host gave none.
			* @param message - Host-supplied detail, safe to show.
			*/
			constructor(code, message) {
				super(message);
				this.code = code;
				this.name = "TtsClientError";
			}
		};
		/**
		* Read the Host's resolved engine configuration (never secrets).
		* @returns the effective model, voice, endpoint, and key/sample presence.
		*/
		async function fetchTtsStatus() {
			const response = await fetch(MIMOTTS_STATUS_PATH, {
				method: "GET",
				cache: "no-store"
			});
			if (!response.ok) throw new TtsClientError("generic", `status request failed with HTTP ${response.status}`);
			return await response.json();
		}
		/**
		* Synthesize one text into playable WAV audio.
		* @param request - text and optional style/voice overrides (settings-page
		* audition previews unsaved values through these).
		* @returns the WAV payload as a Blob ready for `URL.createObjectURL`.
		* @throws {TtsClientError} when the Host refuses or the transport fails.
		*/
		async function requestSpeech(request) {
			let response;
			try {
				response = await fetch(MIMOTTS_SYNTHESIZE_PATH, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(request)
				});
			} catch (error) {
				throw new TtsClientError("generic", error instanceof Error ? error.message : String(error));
			}
			if (response.ok) return await response.blob();
			let code = "generic";
			let message = `synthesize request failed with HTTP ${response.status}`;
			try {
				const body = await response.json();
				if (typeof body.error?.code === "string") code = body.error.code;
				if (typeof body.error?.message === "string") message = body.error.message;
			} catch {}
			throw new TtsClientError(code, message);
		}
		/**
		* List the persisted speech history.
		* @returns the recordings index (empty when none recorded yet).
		*/
		async function fetchRecordings() {
			const response = await fetch(MIMOTTS_RECORDINGS_PATH, {
				method: "GET",
				cache: "no-store"
			});
			if (!response.ok) throw new TtsClientError("generic", `recordings request failed with HTTP ${response.status}`);
			return await response.json();
		}
		/**
		* Synthesize and persist one text, returning both the audio and its identity
		* in history. Used by the speak action so every read-aloud is remembered.
		* @param request - text and optional style/voice overrides.
		* @returns the WAV blob and the new recording reference.
		* @throws {TtsClientError} when the Host refuses or the transport fails.
		*/
		async function requestRecording(request) {
			let response;
			try {
				response = await fetch(MIMOTTS_RECORDINGS_PATH, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(request)
				});
			} catch (error) {
				throw new TtsClientError("generic", error instanceof Error ? error.message : String(error));
			}
			if (response.ok) {
				const blob = await response.blob();
				const header = response.headers.get(MIMOTTS_RECORDING_HEADER);
				let ref = {
					recId: "",
					verId: ""
				};
				if (header !== null) try {
					ref = JSON.parse(atob(header));
				} catch {}
				return {
					blob,
					ref
				};
			}
			let code = "generic";
			let message = `recording request failed with HTTP ${response.status}`;
			try {
				const body = await response.json();
				if (typeof body.error?.code === "string") code = body.error.code;
				if (typeof body.error?.message === "string") message = body.error.message;
			} catch {}
			throw new TtsClientError(code, message);
		}
		/**
		* Re-synthesize a recording's text with the engine's current settings,
		* appending a new version. Earlier versions stay intact for comparison.
		* @param recId - the recording node id.
		* @returns the new version's reference.
		*/
		async function resynthesizeRecording(recId) {
			let response;
			try {
				response = await fetch(`${MIMOTTS_RECORDINGS_PATH}/resynth?rec=${encodeURIComponent(recId)}`, { method: "POST" });
			} catch (error) {
				throw new TtsClientError("generic", error instanceof Error ? error.message : String(error));
			}
			if (response.ok) return await response.json();
			let message = `re-synthesis failed with HTTP ${response.status}`;
			try {
				const body = await response.json();
				if (typeof body.error?.message === "string") message = body.error.message;
			} catch {}
			throw new TtsClientError("generic", message);
		}
		/**
		* Delete one version from history.
		* @param recId - the recording node id.
		* @param verId - the version id to remove.
		*/
		async function deleteRecordingVersion(recId, verId) {
			const response = await fetch(`${MIMOTTS_RECORDINGS_PATH}/version?rec=${encodeURIComponent(recId)}&ver=${encodeURIComponent(verId)}`, { method: "DELETE" });
			if (!response.ok && response.status !== 204) throw new TtsClientError("generic", `delete failed with HTTP ${response.status}`);
		}
		/**
		* The URL serving one version's WAV file.
		* @param recId - the recording node id.
		* @param verId - the version id.
		* @returns an absolute path under the plugin's recordings route.
		*/
		function recordingFileUrl(recId, verId) {
			return `${MIMOTTS_RECORDINGS_PATH}/file?rec=${encodeURIComponent(recId)}&ver=${encodeURIComponent(verId)}`;
		}
		/** List the hand-saved voice descriptions, newest first. */
		async function fetchVoices() {
			const response = await fetch(MIMOTTS_VOICES_PATH, {
				method: "GET",
				cache: "no-store"
			});
			if (!response.ok) throw new TtsClientError("generic", `voices request failed with HTTP ${response.status}`);
			return await response.json();
		}
		/** Save one named voice description; returns the stored entry. */
		async function saveVoice(name, prompt) {
			let response;
			try {
				response = await fetch(MIMOTTS_VOICES_PATH, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						name,
						prompt
					})
				});
			} catch (error) {
				throw new TtsClientError("generic", error instanceof Error ? error.message : String(error));
			}
			if (response.ok) return await response.json();
			throw new TtsClientError("generic", await response.text().catch(() => "") || `save voice failed with HTTP ${response.status}`);
		}
		/** Delete one saved voice by id. */
		async function deleteVoice(id) {
			const response = await fetch(`${MIMOTTS_VOICES_PATH}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
			if (!response.ok && response.status !== 204) throw new TtsClientError("generic", `delete voice failed with HTTP ${response.status}`);
		}
		/** List clone-reference samples, newest first. */
		async function fetchCloneSamples() {
			const response = await fetch(MIMOTTS_CLONE_SAMPLES_PATH, {
				method: "GET",
				cache: "no-store"
			});
			if (!response.ok) throw new TtsClientError("generic", `clone samples request failed with HTTP ${response.status}`);
			return await response.json();
		}
		/** Copy a local audio file into the sample library and register it. */
		async function saveCloneSample(sourcePath, name) {
			let response;
			try {
				response = await fetch(MIMOTTS_CLONE_SAMPLES_PATH, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						path: sourcePath,
						name
					})
				});
			} catch (error) {
				throw new TtsClientError("generic", error instanceof Error ? error.message : String(error));
			}
			if (response.ok) return await response.json();
			throw new TtsClientError("generic", await response.text().catch(() => "") || `save sample failed with HTTP ${response.status}`);
		}
		/** Delete one clone-reference sample by id. */
		async function deleteCloneSample(id) {
			const response = await fetch(`${MIMOTTS_CLONE_SAMPLES_PATH}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
			if (!response.ok && response.status !== 204) throw new TtsClientError("generic", `delete sample failed with HTTP ${response.status}`);
		}
		// src/client/chat-text.ts
		/**
		* Extract the speakable text of one finalized assistant message.
		* @param snapshot - current Chat snapshot of the viewed Session.
		* @param messageId - durable identity of the target assistant message.
		* @returns the message's text blocks joined in order, or undefined when the
		* message is not in the loaded window.
		*/
		function speakableTextFor(snapshot, messageId) {
			const matches = [];
			for (const node of snapshot.nodes.values()) {
				if (node.kind !== "assistant-step") continue;
				const candidate = node;
				const data = candidate.data;
				const blocks = data.finalNode?.blocks ?? data.blocks;
				if (data.finalNode?.messageId !== messageId) continue;
				const text = blocks.filter((block) => block.kind === "text").map((block) => block.text).join("\n").trim();
				matches.push({
					anchorSeq: candidate.anchorSeq,
					visibility: candidate.visibility,
					text
				});
			}
			if (matches.length === 0) return void 0;
			return (matches.find((match) => match.visibility === "visible") ?? matches[0]).text;
		}
		// src/client/PlayerBar.tsx
		/**
		* The compact player bar: play/pause, a draggable progress track, and the
		* position/duration readout.
		*
		* The track is a `role="slider"` surface — pointer drag with capture,
		* click-to-seek, and arrow-key seeking — so the progress bar is operable
		* without a pointer. Dragging seeks continuously: WAV playback from an object
		* URL repositions cheaply, and the thumb follows the pointer instead of
		* lagging behind it.
		* @module dsh-mimotts/client/PlayerBar
		*/
		/** Format seconds as `m:ss` (clamped at zero; durations are short). */
		function clock(seconds) {
			const whole = Math.max(0, Math.floor(seconds));
			const minutes = Math.floor(whole / 60);
			const remainder = whole % 60;
			return `${String(minutes)}:${remainder < 10 ? "0" : ""}${String(remainder)}`;
		}
		/**
		* Render one player bar.
		* @param props - playback state, controls, and localized names.
		* @returns the play control, the seekable track, and the time readout.
		*/
		function PlayerBar({ state, onToggle, onSeek, labels }) {
			const trackRef = (0, react.useRef)(null);
			const [dragging, setDragging] = (0, react.useState)(false);
			const duration = state.duration > 0 ? state.duration : 0;
			const ratio = duration > 0 ? Math.min(1, state.currentTime / duration) : 0;
			/** @param clientX - pointer x in viewport coordinates. @returns the seek target in seconds. */
			const positionAt = (0, react.useCallback)((clientX) => {
				const track = trackRef.current;
				if (track === null) return 0;
				const bounds = track.getBoundingClientRect();
				return (bounds.width > 0 ? Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width)) : 0) * duration;
			}, [duration]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "mimotts-bar",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "mimotts-barButton",
						"aria-label": state.playing ? labels.pause : labels.play,
						onClick: onToggle,
						children: state.playing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPauseOutlineRegular, { size: 14 }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, { size: 14 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: trackRef,
						className: dragging ? "mimotts-track mimotts-trackDragging" : "mimotts-track",
						role: "slider",
						tabIndex: 0,
						"aria-label": labels.progress,
						"aria-valuemin": 0,
						"aria-valuemax": Math.max(0, Math.round(duration)),
						"aria-valuenow": Math.round(state.currentTime),
						"aria-valuetext": `${clock(state.currentTime)} / ${clock(duration)}`,
						onPointerDown: (event) => {
							event.currentTarget.setPointerCapture(event.pointerId);
							setDragging(true);
							onSeek(positionAt(event.clientX));
						},
						onPointerMove: (event) => {
							if (!dragging) return;
							onSeek(positionAt(event.clientX));
						},
						onPointerUp: (event) => {
							if (!dragging) return;
							setDragging(false);
							if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
							onSeek(positionAt(event.clientX));
						},
						onPointerCancel: () => {
							setDragging(false);
						},
						onKeyDown: (event) => {
							const step = event.shiftKey ? 15 : 5;
							if (event.key === "ArrowRight" || event.key === "ArrowUp") {
								event.preventDefault();
								onSeek(state.currentTime + step);
							} else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
								event.preventDefault();
								onSeek(state.currentTime - step);
							} else if (event.key === "Home") {
								event.preventDefault();
								onSeek(0);
							} else if (event.key === "End" && duration > 0) {
								event.preventDefault();
								onSeek(duration);
							}
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "mimotts-fill",
							style: { width: `${(ratio * 100).toFixed(2)}%` }
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "mimotts-thumb",
							style: { left: `${(ratio * 100).toFixed(2)}%` }
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "mimotts-time",
						children: [
							clock(state.currentTime),
							" / ",
							clock(duration)
						]
					})
				]
			});
		}
		// src/client/SpeakerIcon.tsx
		const Artwork = ({ size = 16, className }) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
			width: size,
			height: size,
			viewBox: "0 0 16 16",
			fill: "none",
			"aria-hidden": "true",
			focusable: "false",
			className,
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M2.5 6h2.1L8 3.2v9.6L4.6 10H2.5a.5.5 0 0 1-.5-.5v-3a.5.5 0 0 1 .5-.5z",
					fill: "currentColor"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M10.2 5.6a3.4 3.4 0 0 1 0 4.8",
					stroke: "currentColor",
					strokeWidth: "1.2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M12.6 3.6a6.6 6.6 0 0 1 0 8.8",
					stroke: "currentColor",
					strokeWidth: "1.2",
					strokeLinecap: "round",
					opacity: "0.65"
				})
			]
		});
		/** Regular one-pixel volume artwork. */
		const IconVolumeOutlineRegular = (props) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Artwork, { ...props });
		// src/client/use-audio-player.ts
		/**
		* The playback engine behind every player this plugin renders: one hidden
		* `HTMLAudioElement` per mounted player, mirrored into React state, with a
		* module-local registry so starting one player pauses the other.
		*
		* The registry is deliberately module-local mutable UI state: it coordinates
		* components of this one plugin bundle and lives in the browser only. Business
		* and transport state stay in the settings namespace and the Host routes.
		* @module dsh-mimotts/client/use-audio-player
		*/
		/** The one player currently allowed to advance, if any. */
		let activeElement = null;
		const IDLE = {
			playing: false,
			currentTime: 0,
			duration: 0,
			ended: false
		};
		/**
		* Bind one audio source to playback state and controls.
		*
		* A new `source` replaces the element: the old one pauses and detaches, and
		* playback state returns to zero. Passing null keeps the hook idle.
		* @param source - object URL of the WAV to play, or null.
		* @returns playback state plus the toggle and seek controls.
		*/
		function useAudioPlayer(source) {
			const [state, setState] = (0, react.useState)(IDLE);
			const elementRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (source === null) return;
				const audio = new Audio(source);
				elementRef.current = audio;
				const publish = (patch) => {
					setState((previous) => ({
						...previous,
						...patch
					}));
				};
				const onTime = () => {
					publish({ currentTime: audio.currentTime });
				};
				const onLoaded = () => {
					publish({ duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
				};
				const onPlay = () => {
					activeElement = audio;
					publish({
						playing: true,
						ended: false
					});
				};
				const onPause = () => {
					if (activeElement === audio) activeElement = null;
					publish({ playing: false });
				};
				const onEnded = () => {
					if (activeElement === audio) activeElement = null;
					publish({
						playing: false,
						ended: true,
						currentTime: 0
					});
				};
				audio.addEventListener("timeupdate", onTime);
				audio.addEventListener("loadedmetadata", onLoaded);
				audio.addEventListener("durationchange", onLoaded);
				audio.addEventListener("play", onPlay);
				audio.addEventListener("pause", onPause);
				audio.addEventListener("ended", onEnded);
				setState({
					playing: false,
					currentTime: 0,
					duration: 0,
					ended: false
				});
				return () => {
					if (activeElement === audio) activeElement = null;
					audio.pause();
					audio.removeAttribute("src");
					audio.load();
					audio.removeEventListener("timeupdate", onTime);
					audio.removeEventListener("loadedmetadata", onLoaded);
					audio.removeEventListener("durationchange", onLoaded);
					audio.removeEventListener("play", onPlay);
					audio.removeEventListener("pause", onPause);
					audio.removeEventListener("ended", onEnded);
					elementRef.current = null;
				};
			}, [source]);
			return {
				state,
				toggle: (0, react.useCallback)(() => {
					const audio = elementRef.current;
					if (audio === null) return;
					if (audio.paused) {
						if (activeElement !== null && activeElement !== audio) activeElement.pause();
						if (audio.ended) audio.currentTime = 0;
						audio.play().catch(() => {
							setState((previous) => ({
								...previous,
								playing: false
							}));
						});
					} else audio.pause();
				}, []),
				seek: (0, react.useCallback)((seconds) => {
					const audio = elementRef.current;
					if (audio === null) return;
					const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
					const target = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
					audio.currentTime = target;
					setState((previous) => ({
						...previous,
						currentTime: target,
						ended: false
					}));
				}, []),
				pause: (0, react.useCallback)(() => {
					const audio = elementRef.current;
					if (audio !== null) audio.pause();
				}, [])
			};
		}
		// src/client/SpeakAction.tsx
		/**
		* The speak entry in the finalized assistant message's action strip: a volume
		* button that synthesizes the message with MiMo TTS, and — once audio exists —
		* a floating mini player with a draggable progress bar.
		*
		* The button lives exactly where the platform keeps per-message actions
		* (between copy and branch). The player floats below the icon row so the row's
		* 28px chrome never reflows; while a player is open the strip stops fading on
		* hover-out (`styles.ts`), so audio stays visible wherever the pointer goes.
		* @module dsh-mimotts/client/SpeakAction
		*/
		/**
		* Map a failure onto the dictionary key the entry shows.
		* @param failure - the synthesis failure, or `empty` for a text-less message.
		* @returns the localized copy key.
		*/
		function errorKeyFor(failure) {
			if (failure === "empty") return "emptyText";
			if (failure === "unconfigured") return "error.notConfigured";
			switch (failure.code) {
				case "not-configured": return "error.notConfigured";
				case "bad-request": return "error.badRequest";
				case "text-too-long": return "error.badRequest";
				case "timeout": return "error.timeout";
				case "upstream-error": return "error.upstream";
				case "invalid-audio": return "error.invalidAudio";
				case "voice-sample-unreadable": return "error.voiceSample";
				default: return "error.generic";
			}
		}
		/**
		* Render one message's speak control and open player.
		* @param props - the message identity, the injected engine verbs, the Chat
		* selector hook, and localized copy.
		* @returns the volume button with its optional player and failure notice.
		*/
		function SpeakAction({ messageId, useChat, useStatus, ensureStatus, t }) {
			const status = useStatus((snapshot) => snapshot);
			const text = useChat((snapshot) => speakableTextFor(snapshot, messageId));
			const [phase, setPhase] = (0, react.useState)("idle");
			const [failure, setFailure] = (0, react.useState)(null);
			const [source, setSource] = (0, react.useState)(null);
			const player = useAudioPlayer(source);
			const toggle = player.toggle;
			const [panelOpen, setPanelOpen] = (0, react.useState)(false);
			const rootRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (!panelOpen) return;
				const onPointerDown = (event) => {
					const root = rootRef.current;
					if (root !== null && root.contains(event.target)) return;
					setPanelOpen(false);
					player.pause();
				};
				const onKeyDown = (event) => {
					if (event.key !== "Escape") return;
					setPanelOpen(false);
					player.pause();
				};
				document.addEventListener("pointerdown", onPointerDown);
				document.addEventListener("keydown", onKeyDown);
				return () => {
					document.removeEventListener("pointerdown", onPointerDown);
					document.removeEventListener("keydown", onKeyDown);
				};
			}, [panelOpen]);
			const autoplay = (0, react.useRef)(false);
			const sourceRef = (0, react.useRef)(null);
			sourceRef.current = source;
			(0, react.useEffect)(() => () => {
				if (sourceRef.current !== null) URL.revokeObjectURL(sourceRef.current);
			}, []);
			(0, react.useEffect)(() => {
				if (source === null || !autoplay.current) return;
				autoplay.current = false;
				toggle();
			}, [source, toggle]);
			const onClick = (0, react.useCallback)(() => {
				if (phase === "loading") return;
				if (source !== null) {
					if (!panelOpen) setPanelOpen(true);
					player.toggle();
					return;
				}
				if (text === void 0 || text === "") {
					setFailure("empty");
					return;
				}
				if (!status.configured) {
					setFailure("unconfigured");
					return;
				}
				setPhase("loading");
				setFailure(null);
				setPanelOpen(true);
				requestRecording({ text }).then(({ blob }) => {
					autoplay.current = true;
					setPhase("ready");
					setSource((previous) => {
						if (previous !== null) URL.revokeObjectURL(previous);
						return URL.createObjectURL(blob);
					});
				}).catch((error) => {
					setPhase("error");
					setFailure(error instanceof TtsClientError ? error : new TtsClientError("generic", String(error)));
				});
			}, [
				phase,
				player,
				source,
				status.configured,
				text
			]);
			const open = source !== null;
			const buttonLabel = phase === "loading" ? t("synthesize") : player.state.playing ? t("pause") : open ? t("play") : t("speak");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				ref: rootRef,
				className: open ? "mimotts-root mimotts-open" : "mimotts-root",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
						label: buttonLabel,
						side: "bottom",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "mimotts-button",
							"aria-label": buttonLabel,
							"aria-pressed": player.state.playing,
							onClick,
							onMouseEnter: ensureStatus,
							onFocus: ensureStatus,
							children: phase === "loading" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "mimotts-spin",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconLoadingOutlineRegular, { size: 15 })
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(IconVolumeOutlineRegular, { size: 15 })
						})
					}),
					failure !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
						label: t(errorKeyFor(failure)),
						side: "bottom",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "mimotts-failure",
							role: "img",
							"aria-label": t(errorKeyFor(failure)),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningTriangleOutlineRegular, { size: 14 })
						})
					}) : null,
					panelOpen && open ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "mimotts-panel",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayerBar, {
							state: player.state,
							onToggle: player.toggle,
							onSeek: player.seek,
							labels: {
								play: t("play"),
								pause: t("pause"),
								progress: t("progress")
							}
						})
					}) : null
				]
			});
		}
		// src/client/ConfirmDeleteButton.tsx
		/**
		* A delete button that asks once more before acting.
		*
		* First press arms it (the label turns into a confirmation question); a second
		* press within three seconds runs the delete. Any other interaction or the
		* timeout disarms it. Kept as an inline two-step instead of a modal so a
		* mis-click on a long history list costs one extra click, not a dialog.
		* @module dsh-mimotts/client/ConfirmDeleteButton
		*/
		/** How long the armed state survives without a second press. */
		const ARM_TIMEOUT_MS = 3e3;
		/** Render the two-step delete button. */
		function ConfirmDeleteButton({ label, confirmLabel, onConfirm, className = "mimotts-recButton", disabled = false }) {
			const [armed, setArmed] = (0, react.useState)(false);
			const timer = (0, react.useRef)(null);
			(0, react.useEffect)(() => () => {
				if (timer.current !== null) clearTimeout(timer.current);
			}, []);
			const onClick = () => {
				if (!armed) {
					setArmed(true);
					if (timer.current !== null) clearTimeout(timer.current);
					timer.current = setTimeout(() => {
						setArmed(false);
					}, ARM_TIMEOUT_MS);
					return;
				}
				if (timer.current !== null) clearTimeout(timer.current);
				setArmed(false);
				onConfirm();
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: armed ? `${className} mimotts-confirmArmed` : className,
				disabled,
				onClick,
				children: armed ? confirmLabel : label
			});
		}
		// src/client/VoiceHistoryModal.tsx
		/**
		* Small modal over the Plugins-page card: hand-saved voice descriptions.
		*
		* The list loads on open only, and nothing is written unless the user presses
		* Save. Picking an entry stages its prompt into the card's draft (it does not
		* save by itself), so the user still reviews and saves the form as usual.
		* @module dsh-mimotts/client/VoiceHistoryModal
		*/
		/** Render the modal, or null when it is not mounted. */
		function VoiceHistoryModal({ currentPrompt, disabled, onPick, onClose, t }) {
			const [index, setIndex] = (0, react.useState)(null);
			const [name, setName] = (0, react.useState)("");
			const [busy, setBusy] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			const load = (0, react.useCallback)(() => {
				setError(null);
				fetchVoices().then(setIndex).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
			}, []);
			(0, react.useEffect)(() => {
				load();
			}, [load]);
			(0, react.useEffect)(() => {
				const onKey = (event) => {
					if (event.key === "Escape") onClose();
				};
				window.addEventListener("keydown", onKey);
				const previousOverflow = document.body.style.overflow;
				document.body.style.overflow = "hidden";
				return () => {
					window.removeEventListener("keydown", onKey);
					document.body.style.overflow = previousOverflow;
				};
			}, [onClose]);
			const onSave = (0, react.useCallback)(() => {
				if (busy || name.trim() === "" || currentPrompt.trim() === "") return;
				setBusy(true);
				setError(null);
				saveVoice(name, currentPrompt).then(() => {
					setName("");
					load();
				}).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure))).finally(() => {
					setBusy(false);
				});
			}, [
				busy,
				name,
				currentPrompt,
				load
			]);
			const onDelete = (0, react.useCallback)((id) => {
				setError(null);
				deleteVoice(id).then(load).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
			}, [load]);
			return (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "mimotts-modalBackdrop",
				onMouseDown: (event) => {
					if (event.target === event.currentTarget) onClose();
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "mimotts-modal",
					role: "dialog",
					"aria-modal": "true",
					"aria-label": t("voiceHistoryTitle"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "mimotts-modalHead",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
								className: "mimotts-modalTitle",
								children: t("voiceHistoryTitle")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "mimotts-barButton",
								onClick: onClose,
								"aria-label": t("close"),
								children: "×"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-auditionHint",
							children: t("voiceHistoryHint")
						}),
						error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-fieldError",
							role: "status",
							children: error
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "mimotts-modalBody",
							children: index === null || index.entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-recButtonEmpty",
								children: t("voiceHistoryEmpty")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
								className: "mimotts-voiceList",
								children: index.entries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
									className: "mimotts-voiceItem",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: "mimotts-voiceItemHead",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
												className: "mimotts-voiceName",
												children: entry.name
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "mimotts-voiceDate",
												children: new Date(entry.createdAt).toLocaleString()
											})]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
											className: "mimotts-voicePrompt",
											title: entry.prompt,
											children: entry.prompt
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: "mimotts-voiceActions",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: "mimotts-recButton",
												disabled,
												onClick: () => {
													onPick(entry.prompt);
													onClose();
												},
												children: t("voiceUse")
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmDeleteButton, {
												label: t("deleteVersion"),
												confirmLabel: t("confirmDelete"),
												onConfirm: () => {
													onDelete(entry.id);
												}
											})]
										})
									]
								}, entry.id))
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "mimotts-voiceSaveRow",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "mimotts-voiceNameInput",
								disabled: disabled || busy,
								value: name,
								placeholder: t("voiceNamePlaceholder"),
								maxLength: 50,
								onChange: (event) => {
									setName(event.target.value);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "mimotts-recButton",
								disabled: disabled || busy || name.trim() === "" || currentPrompt.trim() === "",
								onClick: onSave,
								children: busy ? t("voiceSaving") : t("voiceSaveCurrent")
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-auditionHint",
							children: t("voiceSaveHint")
						})
					]
				})
			}), document.body);
		}
		// src/client/CloneSampleModal.tsx
		/**
		* Modal for the voice-clone reference-audio library.
		*
		* Add copies a local mp3/wav into the plugin's data directory (the original
		* stays untouched). Picking a sample stages its id into the card's draft;
		* nothing is saved until the card is saved.
		* @module dsh-mimotts/client/CloneSampleModal
		*/
		/** Render the modal. */
		function CloneSampleModal({ currentId, disabled, onPick, onDeleted, onClose, t }) {
			const [index, setIndex] = (0, react.useState)(null);
			const [path, setPath] = (0, react.useState)("");
			const [name, setName] = (0, react.useState)("");
			const [busy, setBusy] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			const load = (0, react.useCallback)(() => {
				setError(null);
				fetchCloneSamples().then(setIndex).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
			}, []);
			(0, react.useEffect)(() => {
				load();
			}, [load]);
			(0, react.useEffect)(() => {
				const onKey = (event) => {
					if (event.key === "Escape") onClose();
				};
				window.addEventListener("keydown", onKey);
				const previousOverflow = document.body.style.overflow;
				document.body.style.overflow = "hidden";
				return () => {
					window.removeEventListener("keydown", onKey);
					document.body.style.overflow = previousOverflow;
				};
			}, [onClose]);
			const onSave = (0, react.useCallback)(() => {
				if (busy || path.trim() === "" || name.trim() === "") return;
				setBusy(true);
				setError(null);
				saveCloneSample(path.trim(), name.trim()).then((entry) => {
					setPath("");
					setName("");
					onPick(entry.id);
					load();
				}).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure))).finally(() => {
					setBusy(false);
				});
			}, [
				busy,
				path,
				name,
				onPick,
				load
			]);
			const onDelete = (0, react.useCallback)((id) => {
				setError(null);
				deleteCloneSample(id).then(() => {
					onDeleted(id);
					load();
				}).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
			}, [load, onDeleted]);
			return (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "mimotts-modalBackdrop",
				onMouseDown: (event) => {
					if (event.target === event.currentTarget) onClose();
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "mimotts-modal",
					role: "dialog",
					"aria-modal": "true",
					"aria-label": t("cloneSampleTitle"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "mimotts-modalHead",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
								className: "mimotts-modalTitle",
								children: t("cloneSampleTitle")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "mimotts-barButton",
								onClick: onClose,
								"aria-label": t("close"),
								children: "×"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-auditionHint",
							children: t("cloneSampleHint")
						}),
						error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-fieldError",
							role: "status",
							children: error
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "mimotts-modalBody",
							children: index === null || index.entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-recButtonEmpty",
								children: t("cloneSampleEmpty")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
								className: "mimotts-voiceList",
								children: index.entries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
									className: "mimotts-voiceItem",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "mimotts-voiceItemHead",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", {
											className: "mimotts-voiceName",
											children: [entry.name, entry.id === currentId ? ` · ${t("cloneCurrent")}` : ""]
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "mimotts-voiceDate",
											children: [
												new Date(entry.createdAt).toLocaleString(),
												" · ",
												Math.round(entry.bytes / 1024),
												" KB"
											]
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "mimotts-voiceActions",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "mimotts-recButton",
											disabled,
											onClick: () => {
												onPick(entry.id);
												onClose();
											},
											children: t("voiceUse")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmDeleteButton, {
											label: t("deleteVersion"),
											confirmLabel: t("confirmDelete"),
											onConfirm: () => {
												onDelete(entry.id);
											}
										})]
									})]
								}, entry.id))
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "mimotts-sampleSave",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: "mimotts-voiceNameInput",
									disabled: disabled || busy,
									value: path,
									placeholder: t("clonePathPlaceholder"),
									onChange: (event) => {
										setPath(event.target.value);
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: "mimotts-voiceNameInput",
									disabled: disabled || busy,
									value: name,
									placeholder: t("cloneNamePlaceholder"),
									maxLength: 50,
									onChange: (event) => {
										setName(event.target.value);
									}
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "mimotts-recButton",
									disabled: disabled || busy || path.trim() === "" || name.trim() === "",
									onClick: onSave,
									children: busy ? t("voiceSaving") : t("cloneAdd")
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-auditionHint",
							children: t("cloneSaveHint")
						})
					]
				})
			}), document.body);
		}
		// src/client/BundleConfigCard.tsx
		/**
		* The plugin's configuration card on the Plugins page: registered into the
		* `plugins.bundle.config` keyed slot (key = the npm package name), it renders
		* inside the bundle's detail page between its description and its rows. The
		* write-only API key (stored through the host credentials store), the MiMo
		* endpoint, model, voice (preset dropdown or clone sample), default style,
		* request budget — plus a sample player that previews the card's current
		* style and voice, including edits not yet saved.
		*
		* The card renders the shared settings form frame, so saving, discarding,
		* override badges, and read-only/unavailable handling follow the platform's
		* configuration-form conventions exactly. The Plugins page dispatches this
		* slot with `view: 'page'` only, but the entry stays honest about it.
		* @module dsh-mimotts/client/BundleConfigCard
		*/
		/**
		* The official preset voices of `mimo-v2.5-tts` (Xiaomi MiMo speech-synthesis
		* docs, 预置音色列表). The voice id is what the API's `audio.voice` takes;
		* the display name is the docs' naming.
		*/
		const PRESET_VOICES = [
			{
				id: "mimo_default",
				name: "MiMo-默认"
			},
			{
				id: "冰糖",
				name: "冰糖"
			},
			{
				id: "茉莉",
				name: "茉莉"
			},
			{
				id: "苏打",
				name: "苏打"
			},
			{
				id: "白桦",
				name: "白桦"
			},
			{
				id: "Mia",
				name: "Mia"
			},
			{
				id: "Chloe",
				name: "Chloe"
			},
			{
				id: "Milo",
				name: "Milo"
			},
			{
				id: "Dean",
				name: "Dean"
			}
		];
		/**
		* Render the plugin's configuration card.
		* @param props - localized copy, the staged form snapshot, and its actions.
		* @returns the configuration form with its sample player, or null for a view
		* this slot does not render (bundle configuration is page-only).
		*/
		function BundleConfigCard({ view, useForm, edit, resetField, save, discard, synthesize, t }) {
			const state = useForm((snapshot) => snapshot);
			const [sampleUrl, setSampleUrl] = (0, react.useState)(null);
			const [busy, setBusy] = (0, react.useState)(false);
			const [failure, setFailure] = (0, react.useState)(null);
			const [historyOpen, setHistoryOpen] = (0, react.useState)(false);
			const [sampleOpen, setSampleOpen] = (0, react.useState)(false);
			const [samples, setSamples] = (0, react.useState)(null);
			const player = useAudioPlayer(sampleUrl);
			const toggle = player.toggle;
			const autoplay = (0, react.useRef)(false);
			const sampleRef = (0, react.useRef)(null);
			sampleRef.current = sampleUrl;
			(0, react.useEffect)(() => () => {
				if (sampleRef.current !== null) URL.revokeObjectURL(sampleRef.current);
			}, []);
			(0, react.useEffect)(() => {
				if (sampleUrl === null || !autoplay.current) return;
				autoplay.current = false;
				toggle();
			}, [sampleUrl, toggle]);
			const modeDraft = state.mode.text.trim() || "voiceclone";
			const promptDraft = state.voiceDesignPrompt.text.trim() || "高中女生，干净清甜真人少女声，有气口呼吸偶尔吞音，不是播音腔，像真人在耳边说话，软软鼻音咬字利落，语速偏快句尾自然软下来，元气弹跳声音落地不飘，情绪变化特别明显：讲喜欢的东西越讲越起劲，被夸会变小声音含笑道嘟囔，笑起来不管不顾笑到岔气，偶尔“诶”“真的假的”脱口而出，对喜欢的人不自觉放软带害羞，嘴硬时小声嘀咕，鼓起勇气才凑近说悄悄话，校园初恋清新风格，夏日午后走廊和风。";
			const designMode = modeDraft === "voicedesign";
			const reloadSamples = (0, react.useCallback)(() => {
				fetchCloneSamples().then(setSamples).catch(() => {
					setSamples(null);
				});
			}, []);
			(0, react.useEffect)(() => {
				if (modeDraft === "voiceclone") reloadSamples();
			}, [modeDraft, reloadSamples]);
			const audition = (0, react.useCallback)(() => {
				if (busy) return;
				setBusy(true);
				setFailure(null);
				synthesize({
					text: AUDITION_TEXT,
					mode: modeDraft,
					voiceDesignPrompt: modeDraft === "voicedesign" ? promptDraft : void 0,
					cloneSampleId: modeDraft === "voiceclone" ? state.cloneSampleId.text.trim() || void 0 : void 0,
					style: state.style.text.trim() === "" ? void 0 : state.style.text,
					voice: state.voice.text.trim() === "" ? void 0 : state.voice.text
				}).then((blob) => {
					autoplay.current = true;
					setBusy(false);
					setSampleUrl((previous) => {
						if (previous !== null) URL.revokeObjectURL(previous);
						return URL.createObjectURL(blob);
					});
				}).catch((error) => {
					setBusy(false);
					setFailure(error instanceof TtsClientError ? error : new TtsClientError("generic", String(error)));
				});
			}, [
				busy,
				modeDraft,
				promptDraft,
				state.cloneSampleId.text,
				state.style.text,
				state.voice.text,
				synthesize
			]);
			if (view !== "page") return null;
			const disabled = !state.writable;
			const failureKey = failure === null ? null : errorKeyFor(failure);
			const voiceDraft = state.voice.text.trim() === "" ? DEFAULT_VOICE : state.voice.text;
			const customVoice = PRESET_VOICES.some((voice) => voice.id === voiceDraft) ? null : voiceDraft;
			const voiceField = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "mimotts-selectField",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: "mimotts-selectLabel",
						htmlFor: "mimotts-voice-select",
						children: t("voice")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
						id: "mimotts-voice-select",
						className: "mimotts-select",
						disabled,
						value: voiceDraft,
						onChange: (event) => {
							edit("voice", event.target.value);
						},
						children: [PRESET_VOICES.map((voice) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
							value: voice.id,
							children: voice.id === "mimo_default" ? `${voice.name}（默认）` : voice.name
						}, voice.id)), customVoice !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
							value: customVoice,
							children: customVoice
						}) : null]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "mimotts-auditionHint",
						children: t("voiceHint")
					})
				]
			});
			const styleField = /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SettingsValueField, {
				id: "mimotts-style",
				label: t("style"),
				hint: t("styleHint"),
				overriddenLabel: t("overridden"),
				resetLabel: t("reset"),
				invalidLabel: t("invalidNumber"),
				disabled,
				...state.style,
				onEdit: (text) => {
					edit("style", text);
				},
				onReset: () => {
					resetField("style");
				}
			});
			const presetFields = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [voiceField, styleField] });
			const selectedSampleId = state.cloneSampleId.text.trim();
			const selectedKnown = samples?.entries.some((entry) => entry.id === selectedSampleId) ?? false;
			const cloneFields = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "mimotts-selectField",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: "mimotts-selectLabel",
						htmlFor: "mimotts-clone-sample",
						children: t("cloneSample")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "mimotts-voiceButtons",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
							id: "mimotts-clone-sample",
							className: "mimotts-select",
							disabled,
							value: selectedSampleId,
							onChange: (event) => {
								edit("cloneSampleId", event.target.value);
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "",
									children: t("cloneNoSample")
								}),
								(samples?.entries ?? []).map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: entry.id,
									children: entry.name
								}, entry.id)),
								selectedSampleId !== "" && !selectedKnown ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: selectedSampleId,
									children: t("cloneMissing")
								}) : null
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "mimotts-recButton",
							disabled,
							onClick: () => {
								setSampleOpen(true);
							},
							children: t("cloneManage")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "mimotts-auditionHint",
						children: t("cloneSampleHint")
					})
				]
			});
			const cloneFieldsWithStyle = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [cloneFields, styleField] });
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.SettingsForm, {
				labels: {
					unavailable: t("unavailable"),
					readOnly: t("readOnly"),
					saveFailed: t("saveFailed"),
					save: t("save"),
					saving: t("saving")
				},
				state,
				onSave: save,
				onDiscard: discard,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SettingsSecretField, {
						id: "mimotts-api-key",
						label: t("apiKey"),
						hint: t("apiKeyHint"),
						text: state.apiKey.text,
						disabled,
						configured: state.apiKeyConfigured,
						stateLabel: state.apiKeyConfigured ? t("apiKeySet") : t("apiKeyUnset"),
						onEdit: (text) => {
							edit("apiKey", text);
						}
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "mimotts-selectField",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: "mimotts-selectLabel",
								htmlFor: "mimotts-mode-select",
								children: t("mode")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								id: "mimotts-mode-select",
								className: "mimotts-select",
								disabled,
								value: modeDraft,
								onChange: (event) => {
									edit("mode", event.target.value);
								},
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "voiceclone",
										children: t("modeClone")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "voicedesign",
										children: t("modeDesign")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "tts",
										children: t("modeTts")
									})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-auditionHint",
								children: t("modeHint")
							})
						]
					}),
					designMode ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "mimotts-textareaField",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: "mimotts-selectLabel",
								htmlFor: "mimotts-prompt",
								children: t("voiceDesignPrompt")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
								id: "mimotts-prompt",
								className: "mimotts-textarea",
								disabled,
								rows: 5,
								value: promptDraft,
								onChange: (event) => {
									edit("voiceDesignPrompt", event.target.value);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "mimotts-textareaFoot",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "mimotts-auditionHint",
									children: t("voiceDesignPromptHint")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "mimotts-voiceButtons",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "mimotts-recButton",
										disabled,
										onClick: () => {
											resetField("voiceDesignPrompt");
										},
										children: t("resetDefault")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "mimotts-recButton",
										disabled,
										onClick: () => {
											setHistoryOpen(true);
										},
										children: t("voiceHistory")
									})]
								})]
							})
						]
					}) : modeDraft === "voiceclone" ? cloneFieldsWithStyle : presetFields,
					historyOpen && designMode ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VoiceHistoryModal, {
						currentPrompt: promptDraft,
						disabled,
						onPick: (prompt) => {
							edit("voiceDesignPrompt", prompt);
						},
						onClose: () => {
							setHistoryOpen(false);
						},
						t
					}) : null,
					sampleOpen && modeDraft === "voiceclone" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CloneSampleModal, {
						currentId: state.cloneSampleId.text,
						disabled,
						onPick: (id) => {
							edit("cloneSampleId", id);
						},
						onDeleted: (id) => {
							if (state.cloneSampleId.text.trim() === id) edit("cloneSampleId", "");
							reloadSamples();
						},
						onClose: () => {
							setSampleOpen(false);
							reloadSamples();
						},
						t
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
						className: "mimotts-advanced",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", {
								className: "mimotts-advancedSummary",
								children: t("advanced")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-auditionHint",
								children: t("advancedHint")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-auditionHint",
								role: "status",
								children: state.apiKeyEnv !== void 0 && state.apiKeyEnv.trim() !== "" ? `${t("apiKeyRef")} ${state.apiKeyEnv}` : t("apiKeyRefDefault")
							}),
							designMode ? presetFields : modeDraft === "voiceclone" ? voiceField : null,
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SettingsValueField, {
								id: "mimotts-max-chars",
								label: t("maxChars"),
								hint: t("maxCharsHint"),
								overriddenLabel: t("overridden"),
								resetLabel: t("reset"),
								invalidLabel: t("invalidNumber"),
								numeric: true,
								disabled,
								...state.maxChars,
								onEdit: (text) => {
									edit("maxChars", text);
								},
								onReset: () => {
									resetField("maxChars");
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SettingsValueField, {
								id: "mimotts-timeout",
								label: t("timeoutMs"),
								hint: t("timeoutMsHint"),
								overriddenLabel: t("overridden"),
								resetLabel: t("reset"),
								invalidLabel: t("invalidNumber"),
								numeric: true,
								disabled,
								...state.timeoutMs,
								onEdit: (text) => {
									edit("timeoutMs", text);
								},
								onReset: () => {
									resetField("timeoutMs");
								}
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "mimotts-audition",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-auditionHint",
								children: t("auditionHint")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "mimotts-auditionRow",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "mimotts-auditionButton",
									disabled: busy,
									onClick: audition,
									children: busy ? t("auditioning") : t("audition")
								}), sampleUrl !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayerBar, {
									state: player.state,
									onToggle: player.toggle,
									onSeek: player.seek,
									labels: {
										play: t("play"),
										pause: t("pause"),
										progress: t("progress")
									}
								}) : null]
							}),
							failureKey !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "mimotts-fieldError",
								role: "status",
								children: t(failureKey)
							}) : null
						]
					})
				]
			});
		}
		// src/client/locales.ts
		/** Dictionary namespace owned by this plugin. */
		const NS = "settings.mimotts";
		/** English copy. */
		const en = {
			nav: "Speech history",
			speak: "Read aloud",
			synthesize: "Synthesizing…",
			playing: "Playing",
			paused: "Paused",
			play: "Play",
			pause: "Pause",
			progress: "Playback position",
			notConfigured: "No MiMo API key is configured yet.",
			emptyText: "This message carries no speakable text.",
			truncated: "The reply is long; only the opening is spoken.",
			"error.notConfigured": "Set the MiMo API key on the plugin card on the Plugins page first.",
			"error.badRequest": "The text could not be spoken as-is.",
			"error.timeout": "MiMo TTS did not answer in time.",
			"error.upstream": "MiMo TTS rejected the request.",
			"error.invalidAudio": "MiMo TTS returned audio that could not be played.",
			"error.voiceSample": "The voice-clone sample could not be read on the Host.",
			"error.generic": "Speech synthesis failed.",
			audition: "Play sample",
			auditioning: "Preparing sample…",
			auditionHint: "Speaks a sample sentence with the settings currently on this card, saved or not.",
			apiKey: "API Key",
			apiKeyHint: "Paste the MiMo API key here. It is stored in the host credentials store and never rides a page response; clearing the field and saving changes nothing.",
			apiKeyRef: "Credential reference:",
			apiKeyRefDefault: "Credential reference: MIMO_API_KEY (default).",
			apiKeySet: "A key is configured.",
			apiKeyUnset: "No key is configured.",
			baseUrl: "Endpoint base",
			baseUrlHint: "Leave blank to use https://api.xiaomimimo.com/v1; /chat/completions is appended.",
			mode: "Synthesis mode",
			modeHint: "Priority: voice clone → voice design → preset TTS. Whichever you pick starts there and only falls further down on failure.",
			modeDesign: "Voice design",
			modeClone: "Voice clone (default)",
			modeTts: "Preset TTS",
			voiceDesignPrompt: "Voice description",
			voiceDesignPromptHint: "Sent as the user message. Describe age, timbre, mood and pace in 1–4 sentences; leave blank to use the built-in default.",
			labelDesign: "Voice design",
			labelClone: "Voice clone",
			labelTts: "Preset voice",
			cloneSample: "Reference sample",
			cloneSampleHint: "Pick a saved sample from the library. The original file is copied into the plugin data directory; deleting the original will not break it.",
			cloneNoSample: "No sample selected",
			cloneMissing: "Selected sample is missing",
			cloneManage: "Manage samples",
			cloneSampleTitle: "Voice-clone samples",
			cloneSampleEmpty: "No samples yet. Add one below with a local mp3 or wav path.",
			cloneCurrent: "current",
			clonePathPlaceholder: "Local audio path (e.g. D:\\voice.wav)",
			cloneNamePlaceholder: "Sample name",
			cloneAdd: "Add sample",
			cloneSaveHint: "Only mp3/wav, up to 7 MB. The file is copied; the original is untouched.",
			cloneStyleHint: "Optional. Directions for how the cloned voice should speak; leave blank to let the sample speak naturally.",
			model: "Fallback model",
			modelHint: "Used by preset TTS, including the automatic fallback; blank uses mimo-v2.5-tts.",
			voice: "Preset voice",
			voiceHint: "Used in preset mode and whenever clone or design falls back.",
			voiceSamplePath: "Voice-clone sample (Host path)",
			voiceSamplePathHint: "A 5–15 s WAV (24 kHz / 16-bit / mono) on the Host. Leave blank to speak with the preset voice.",
			style: "Default speaking style",
			styleHint: "A natural-language phrase such as \"开心\", \"语速慢\", or \"东北话\". Leave blank to let the model judge for itself (recommended).",
			maxChars: "Max characters per request",
			maxCharsHint: "Longer replies are spoken from the beginning up to this budget, cut at a sentence boundary.",
			timeoutMs: "Request timeout (ms)",
			timeoutMsHint: "Upper bound on one synthesis round-trip to MiMo TTS.",
			overridden: "Overridden",
			reset: "Reset to default",
			advanced: "Advanced settings",
			advancedHint: "Only change these if you know what they do. The MiMo endpoint and models are fixed and cannot be changed here.",
			resetDefault: "Restore default",
			voiceHistory: "History",
			voiceHistoryTitle: "Saved voices",
			voiceHistoryHint: "Saved here only when you press Save. Pick one to fill the description box; the card is not saved until you save it.",
			voiceHistoryEmpty: "Nothing saved yet. Name the current description and save it below.",
			voiceUse: "Use this",
			voiceSaveCurrent: "Save current",
			voiceSaving: "Saving…",
			voiceNamePlaceholder: "Name this voice (e.g. Girl next door)",
			voiceSaveHint: "Saves the description currently in the card, not the last saved one.",
			close: "Close",
			invalidNumber: "Enter a number, or leave blank to use the default.",
			readOnly: "This deployment stores settings read-only.",
			unavailable: "This plugin is not loaded, so it cannot be configured right now.",
			save: "Save",
			saving: "Saving…",
			saveFailed: "The deployment did not accept these values; they were left for you to correct.",
			recordings: "Speech history",
			recordingsEmpty: "No speech recorded yet. Read a message aloud and it is saved here.",
			recordingsHint: "Every read-aloud is saved. Each take shows the mode and voice used; Re-synthesize adds a new take with the current settings and keeps the old ones for comparison.",
			reSynthesize: "Re-synthesize",
			reSynthesizing: "Re-synthesizing…",
			reSynthesizeHint: "Speak this text again with the current settings and add a new version; older versions are kept.",
			deleteVersion: "Delete",
			confirmDelete: "Delete? Click again"
		};
		/** Simplified Chinese copy. */
		const zh = {
			nav: "语音历史",
			speak: "朗读",
			synthesize: "正在合成…",
			playing: "播放中",
			paused: "已暂停",
			play: "播放",
			pause: "暂停",
			progress: "播放进度",
			notConfigured: "尚未配置 MiMo API Key。",
			emptyText: "这条消息没有可朗读的文本。",
			truncated: "回复较长，只朗读开头部分。",
			"error.notConfigured": "请先在「插件」页的本插件卡片里配置 MiMo API Key。",
			"error.badRequest": "这段文本无法直接朗读。",
			"error.timeout": "MiMo TTS 响应超时。",
			"error.upstream": "MiMo TTS 拒绝了这次请求。",
			"error.invalidAudio": "MiMo TTS 返回的音频无法播放。",
			"error.voiceSample": "宿主上的音色克隆样本无法读取。",
			"error.generic": "语音合成失败。",
			audition: "试听",
			auditioning: "正在准备试听…",
			auditionHint: "用卡片当前的设置（含未保存的修改）朗读一句示例。",
			apiKey: "API Key",
			apiKeyHint: "在这里粘贴 MiMo API Key。密钥只存进宿主凭据存储，不会回传到页面；清空后保存不会改动已存的密钥。",
			apiKeyRef: "凭据引用名：",
			apiKeyRefDefault: "凭据引用名：MIMO_API_KEY（默认）。",
			apiKeySet: "已配置密钥。",
			apiKeyUnset: "未配置密钥。",
			baseUrl: "接口地址",
			baseUrlHint: "留空使用 https://api.xiaomimimo.com/v1，自动追加 /chat/completions。",
			mode: "合成方式",
			modeHint: "优先级：音色克隆 → 音色设计 → 预置音色。手动选哪个就从哪一级开始，失败时只会往下一级降。",
			modeDesign: "音色设计",
			modeClone: "音色克隆（默认）",
			modeTts: "预置音色",
			voiceDesignPrompt: "音色描述",
			voiceDesignPromptHint: "作为 user 消息发送。用 1–4 句写清年龄、质感、情绪和语速；留空则使用内置默认描述。",
			labelDesign: "音色设计",
			labelClone: "音色克隆",
			labelTts: "预置音色",
			cloneSample: "参考音频",
			cloneSampleHint: "从样本库里选一段。添加时会把文件复制进插件数据目录，原文件删了也不影响。",
			cloneNoSample: "未选择样本",
			cloneMissing: "所选样本已不存在",
			cloneManage: "管理样本",
			cloneSampleTitle: "音色克隆样本",
			cloneSampleEmpty: "还没有样本。在下面填本地 mp3/wav 路径添加。",
			cloneCurrent: "当前",
			clonePathPlaceholder: "本地音频路径，例如 D:\\voice.wav",
			cloneNamePlaceholder: "给样本起个名字",
			cloneAdd: "添加样本",
			cloneSaveHint: "只支持 mp3/wav，最大 7 MB。文件会被复制一份，原文件不动。",
			cloneStyleHint: "可选：告诉克隆出来的声音该怎么说；留空则按样本自然语气。",
			model: "兜底模型",
			modelHint: "预置音色模式及自动降级时使用；留空使用 mimo-v2.5-tts。",
			voice: "预置音色",
			voiceHint: "预置模式下使用；克隆或设计降级时也用它兜底。",
			voiceSamplePath: "音色克隆样本（宿主路径）",
			voiceSamplePathHint: "宿主上的 5–15 秒 WAV（24kHz/16bit/单声道）。留空则使用预置音色。",
			style: "默认风格",
			styleHint: "自然语言描述，例如「开心」「语速慢」「东北话」。留空由模型自行判断（推荐）。",
			maxChars: "单次最大字符数",
			maxCharsHint: "超出预算的回复只朗读开头，并在句末截断。",
			timeoutMs: "请求超时（毫秒）",
			timeoutMsHint: "单次合成请求的最长等待时间。",
			overridden: "已覆盖",
			reset: "恢复默认",
			advanced: "高级设置",
			advancedHint: "不了解的项不要动。本插件专用于小米 MiMo，接口地址与模型已写死；这里只放字符数、超时和降级用的音色。",
			resetDefault: "恢复默认",
			voiceHistory: "历史",
			voiceHistoryTitle: "已存音色",
			voiceHistoryHint: "只有点「保存当前」才会存到这里。选中一条会填进上面的描述框，仍需保存卡片才生效。",
			voiceHistoryEmpty: "还没有保存过。给当前描述起个名字，在下面保存。",
			voiceUse: "用这个",
			voiceSaveCurrent: "保存当前",
			voiceSaving: "保存中…",
			voiceNamePlaceholder: "给这个音色起个名字，比如「邻家少女」",
			voiceSaveHint: "保存的是卡片里现在的描述，不是上次保存的那份。",
			close: "关闭",
			invalidNumber: "请填数字；留空表示使用默认值。",
			readOnly: "本部署的设置为只读。",
			unavailable: "该插件当前未加载，暂时无法配置。",
			save: "保存",
			saving: "保存中…",
			saveFailed: "本部署没有接受这些值，已保留供你修改。",
			recordings: "语音历史",
			recordingsEmpty: "还没有保存的语音。朗读一条消息就会自动存到这里。",
			recordingsHint: "每次朗读都会保存。每个版本都标出当时用的音色方式；「重新合成」用当前设置生成一个新版本，旧版本保留，方便对比。",
			reSynthesize: "重新合成",
			reSynthesizing: "正在重新合成…",
			reSynthesizeHint: "用当前设置重读这段文字，生成一个新版本；已有的版本会保留。",
			deleteVersion: "删除",
			confirmDelete: "确认删除？再点一次"
		};
		// src/client/RecordingsList.tsx
		/**
		* The speech-history browser: every recorded text, each with its versions.
		* Versions play in place, re-synthesize against the current engine settings
		* (appending a fresh take, old ones kept), or get deleted. There is no
		* dedicated comparison view — per the design, each take is played on its own.
		* @module dsh-mimotts/client/RecordingsList
		*/
		/** Localized short label for a model id; unknown ids are shown verbatim. */
		function modelLabel(model, t) {
			if (model === "mimo-v2.5-tts-voicedesign") return t("labelDesign");
			if (model === "mimo-v2.5-tts-voiceclone") return t("labelClone");
			if (model === "mimo-v2.5-tts") return t("labelTts");
			return model;
		}
		/**
		* Render the persisted speech history with per-version playback, re-synthesis,
		* and deletion.
		* @param props - localized copy.
		* @returns the history list, or an empty-state note before the first load.
		*/
		function RecordingsList({ t }) {
			const [index, setIndex] = (0, react.useState)(null);
			const [error, setError] = (0, react.useState)(null);
			const [busyRec, setBusyRec] = (0, react.useState)(null);
			const load = (0, react.useCallback)(() => {
				setError(null);
				fetchRecordings().then(setIndex).catch((failure) => setError(failure instanceof Error ? failure.message : String(failure)));
			}, []);
			(0, react.useEffect)(() => {
				load();
			}, [load]);
			const onResynth = (0, react.useCallback)((recId) => {
				setBusyRec(recId);
				resynthesizeRecording(recId).then(load).catch((failure) => setError(failure instanceof TtsClientError ? failure.message : String(failure))).finally(() => setBusyRec(null));
			}, [load]);
			const onDelete = (0, react.useCallback)((recId, verId) => {
				deleteRecordingVersion(recId, verId).then(load).catch((failure) => setError(failure instanceof TtsClientError ? failure.message : String(failure)));
			}, [load]);
			if (index === null || index.entries.length === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "mimotts-recordingsEmpty",
				children: t("recordingsEmpty")
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "mimotts-recordings",
				children: [error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "mimotts-fieldError",
					role: "status",
					children: error
				}) : null, index.entries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "mimotts-recording",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "mimotts-recordingHead",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "mimotts-recordingText",
							title: entry.text,
							children: entry.text
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "mimotts-recButton",
							disabled: busyRec === entry.id,
							title: t("reSynthesizeHint"),
							onClick: () => {
								onResynth(entry.id);
							},
							children: busyRec === entry.id ? t("reSynthesizing") : t("reSynthesize")
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "mimotts-versions",
						children: entry.versions.map((version) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							className: "mimotts-version",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("audio", {
									className: "mimotts-versionAudio",
									src: recordingFileUrl(entry.id, version.id),
									controls: true,
									preload: "none"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "mimotts-versionMeta",
									children: [
										new Date(version.createdAt).toLocaleString(),
										` · ${modelLabel(version.model, t)}`,
										version.voice !== null ? ` · ${version.voice}` : "",
										version.style !== null ? ` · ${version.style}` : ""
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConfirmDeleteButton, {
									label: t("deleteVersion"),
									confirmLabel: t("confirmDelete"),
									onConfirm: () => {
										onDelete(entry.id, version.id);
									}
								})
							]
						}, version.id))
					})]
				}, entry.id))]
			});
		}
		// src/client/RecordingsPage.tsx
		/**
		* The `语音历史` settings page: every read-aloud recording, each with its
		* versions for in-place playback, re-synthesis, and deletion. Configuration
		* lives on the Plugins page's bundle card (`plugins.bundle.config`); this
		* page owns the feature surface instead.
		* @module dsh-mimotts/client/RecordingsPage
		*/
		/**
		* Render the speech-history settings page.
		* @param props - localized copy.
		* @returns the recordings list with its heading and hint.
		*/
		function RecordingsPage({ t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "mimotts-recordingsPage",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
						className: "mimotts-recordingsTitle",
						children: t("recordings")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "mimotts-recordingsHintText",
						children: t("recordingsHint")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RecordingsList, { t })
				]
			});
		}
		// src/client/status.ts
		/**
		* The engine-status mirror shared by the speak entries and the settings page.
		*
		* One `GET /api/mimotts/status` answers every mounted control: entries lazy-
		* load it on first hover/focus, the settings page refreshes it after each
		* write that could change whether a key exists. Failures publish the
		* "unconfigured" view rather than an error state — a missing answer must not
		* claim a key exists.
		* @module dsh-mimotts/client/status
		*/
		/** Model id shown before the first status read lands. */
		function defaultModelFor(mode) {
			if (mode === "voiceclone") return VOICE_CLONE_MODEL;
			if (mode === "voicedesign") return VOICE_DESIGN_MODEL;
			return DEFAULT_MODEL;
		}
		const store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
			configured: false,
			mode: DEFAULT_MODE,
			model: defaultModelFor(DEFAULT_MODE),
			voice: DEFAULT_VOICE,
			hasVoiceSample: false,
			baseUrl: DEFAULT_BASE_URL
		});
		let inflight = null;
		/**
		* @returns the shared status mirror every control derives from.
		*/
		function ttsStatusStore() {
			return store;
		}
		/**
		* Ensure one status read is under way; concurrent callers share it.
		* @returns the read in flight, which never rejects.
		*/
		function ensureTtsStatus() {
			if (inflight !== null) return inflight;
			inflight = fetchTtsStatus().then((view) => {
				store.set(view);
			}).catch(() => void 0).finally(() => {
				inflight = null;
			});
			return inflight;
		}
		/**
		* Re-read the status even when one is already under way; called after writes
		* that could add or remove the API key.
		* @returns the fresh read, which never rejects.
		*/
		function refreshTtsStatus() {
			inflight = null;
			return ensureTtsStatus();
		}
		// src/client/settings-controller.ts
		/** Form field name of the write-only API key control (not a section field). */
		const API_KEY_CONTROL = "apiKey";
		/** Section fields the card edits; `apiKeyEnv` stays a read-only ref name. */
		const SECTION_SPECS = [
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsTextField)("mode"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsTextField)("voiceDesignPrompt"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsTextField)("voice"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsTextField)("cloneSampleId"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsTextField)("style"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsNumberField)("maxChars"),
			(0, _deepseek_ai_dsh_client_ui_primitives.settingsNumberField)("timeoutMs")
		];
		/**
		* Bridges the `mimotts` configuration namespace onto the Plugins-page card.
		* @param scope - the bound settings scope for the `mimotts` namespace.
		* @param setCredential - stores a key in the host credentials store.
		*/
		var TtsSettingsController = class {
			scope;
			setCredential;
			form;
			store;
			unsubscribeStatus;
			status = ttsStatusStore();
			constructor(scope, setCredential) {
				this.scope = scope;
				this.setCredential = setCredential;
				this.form = new _deepseek_ai_dsh_client_ui_primitives.SettingsFormModel(scope, SECTION_SPECS, [{
					field: API_KEY_CONTROL,
					write: (text) => this.writeApiKey(text)
				}]);
				this.store = this.form.bind(() => this.projection());
				this.unsubscribeStatus = this.status.subscribe(() => {
					this.store.set(this.projection());
				});
				refreshTtsStatus();
			}
			/**
			* Build the face the card's slot registration injects.
			* @returns the card's snapshot and its form actions.
			*/
			inject() {
				const actions = this.form.actions();
				return {
					hooks: { form: this.store },
					edit: (field, text) => {
						actions.edit(field, text);
					},
					resetField: (field) => {
						actions.resetField(field);
					},
					save: () => {
						actions.save();
					},
					discard: () => {
						actions.discard();
					},
					synthesize: (request) => requestSpeech(request)
				};
			}
			/** Release form and status subscriptions. */
			dispose() {
				this.unsubscribeStatus();
				this.form.dispose();
			}
			/**
			* Store one typed key under the section's credential reference. A blank
			* draft never reaches here (the form model writes nothing for it); a
			* successful write refreshes the status mirror, so the configured flag
			* follows immediately.
			* @param text - the literal API key as typed.
			* @returns whether the host accepted the write.
			*/
			async writeApiKey(text) {
				const ref = (this.scope.getSnapshot().value?.apiKeyEnv ?? "").trim();
				if (ref === "") return false;
				const ok = await this.setCredential(ref, text.trim());
				if (ok) refreshTtsStatus();
				return ok;
			}
			/** @returns the card projection rebuilt from the form and the status mirror. */
			projection() {
				return {
					...this.form.shell(),
					apiKey: this.form.field(API_KEY_CONTROL),
					apiKeyConfigured: this.status.getSnapshot().configured,
					apiKeyEnv: this.scope.getSnapshot().value?.apiKeyEnv,
					mode: this.form.field("mode"),
					voiceDesignPrompt: this.form.field("voiceDesignPrompt"),
					voice: this.form.field("voice"),
					cloneSampleId: this.form.field("cloneSampleId"),
					sampleRoot: this.form.field("sampleRoot"),
					defaultCharacter: this.form.field("defaultCharacter"),
					defaultSample: this.form.field("defaultSample"),
					style: this.form.field("style"),
					maxChars: this.form.field("maxChars"),
					timeoutMs: this.form.field("timeoutMs")
				};
			}
		};
		// src/client/styles.ts
		/**
		* Plugin-owned stylesheet.
		*
		* The in-repo client bundles compile CSS Modules through their tsdown preset;
		* this out-of-tree plugin keeps one plain stylesheet and injects it with the
		* same shape the platform's own bundle loader uses (a `data-plugin-css` style
		* tag owned by the plugin's effect lifetime). Class names are namespaced
		* `mimotts-`, and colors/radii ride the shared `--dsw-*` design tokens so both
		* themes stay correct without owning theme state.
		* @module dsh-mimotts/client/styles
		*/
		/** The plugin's stylesheet text. */
		const CSS = `
.mimotts-root { position: relative; display: inline-flex; align-items: center; }

.mimotts-button {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 6px;
  border: none; border-radius: var(--dsw-radius-sm);
  background: transparent; color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.mimotts-button:hover { background: var(--dsw-alias-interactive-bg-hover); }
.mimotts-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mimotts-button[aria-pressed="true"] { color: var(--dsw-alias-brand-primary); }

.mimotts-failure {
  display: inline-flex; align-items: center; color: var(--dsw-alias-label-error);
  cursor: default;
}

.mimotts-spin { display: inline-flex; animation: mimotts-spin 1.1s linear infinite; }
@keyframes mimotts-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.mimotts-panel {
  position: absolute; top: 50%; left: 100%; transform: translateY(-50%); margin-left: 4px; z-index: 40;
  display: block; width: 280px; padding: 8px 10px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
}

.mimotts-bar { display: flex; align-items: center; gap: 8px; height: 24px; }

.mimotts-barButton {
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; padding: 0;
  border: none; border-radius: var(--dsw-radius-xs);
  background: transparent; color: var(--dsw-alias-label-primary);
  cursor: pointer;
}
.mimotts-barButton:hover { background: var(--dsw-alias-interactive-bg-hover); }

.mimotts-track {
  position: relative; flex: 1 1 auto; height: 14px; cursor: pointer;
  display: flex; align-items: center; touch-action: none;
}
.mimotts-track::before {
  content: ""; position: absolute; left: 0; right: 0; height: 4px;
  background: var(--dsw-alias-border-l3); border-radius: 2px;
}
.mimotts-track:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: var(--dsw-radius-xs); }

.mimotts-fill {
  position: absolute; left: 0; height: 4px; max-width: 100%;
  background: var(--dsw-alias-brand-primary); border-radius: 2px;
}

.mimotts-thumb {
  position: absolute; width: 10px; height: 10px; margin-left: -5px;
  background: var(--dsw-alias-brand-primary); border-radius: 50%;
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2);
}
.mimotts-trackDragging .mimotts-thumb { transform: scale(1.2); }

.mimotts-time {
  flex: 0 0 auto; font-size: 11px; line-height: 1;
  color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mimotts-audition { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.mimotts-auditionHint {
  margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary);
}
.mimotts-auditionRow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.mimotts-auditionRow .mimotts-bar { flex: 1 1 220px; min-width: 180px; }
.mimotts-auditionButton {
  height: 28px; padding: 0 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-button-tool-bar-fill);
  color: var(--dsw-alias-label-primary);
  font-size: 12px; cursor: pointer;
}
.mimotts-auditionButton:hover:not(:disabled) { background: var(--dsw-alias-button-tool-bar-hover); }
.mimotts-auditionButton:disabled { opacity: 0.6; cursor: default; }

.mimotts-fieldError { margin: 0; font-size: 12px; color: var(--dsw-alias-label-error); }

/* Preset-voice dropdown, styled to sit inside the shared settings form frame
   like the primitive text fields around it. */
.mimotts-selectField { display: flex; flex-direction: column; gap: 6px; }
.mimotts-selectLabel { font-size: 13px; line-height: 18px; color: var(--dsw-alias-label-primary); }
.mimotts-select {
  height: 34px; padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.mimotts-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mimotts-select:disabled { opacity: 0.6; cursor: default; }

/* Voice-design prompt: a real textarea so long descriptions stay readable. */
.mimotts-textareaField { display: flex; flex-direction: column; gap: 6px; }
.mimotts-textarea {
  width: 100%; min-height: 96px; padding: 8px 10px; box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 18px; resize: vertical;
}
.mimotts-textarea:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.mimotts-textarea:disabled { opacity: 0.6; cursor: default; }
.mimotts-textareaFoot { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }

/* Advanced settings: collapsed by default so the primary path stays readable. */
.mimotts-advanced {
  display: flex; flex-direction: column; gap: 12px;
  padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l3);
}
.mimotts-advancedSummary {
  font-size: 13px; color: var(--dsw-alias-label-secondary); cursor: pointer;
  padding: 2px 0; list-style-position: inside;
}
.mimotts-advancedSummary:hover { color: var(--dsw-alias-label-primary); }
.mimotts-advanced:not([open]) > :not(.mimotts-advancedSummary) { display: none; }

.mimotts-voiceButtons { display: flex; gap: 8px; flex: 0 0 auto; }
/* 下拉跟在按钮前面时吃掉剩余宽度，别被按钮挤成一条缝。 */
.mimotts-voiceButtons > .mimotts-select { flex: 1 1 auto; min-width: 0; }

.mimotts-modalBackdrop {
  position: fixed; inset: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: center; padding: 24px;
  background: rgba(0, 0, 0, 0.35);
}
.mimotts-modal {
  display: flex; flex-direction: column; gap: 10px;
  width: min(520px, 100%); max-height: min(80vh, 620px);
  padding: 16px; box-sizing: border-box;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg);
}
.mimotts-modalHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.mimotts-modalTitle { margin: 0; font-size: 14px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.mimotts-modalBody { overflow: auto; min-height: 60px; }
.mimotts-voiceList { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.mimotts-voiceItem { padding: 10px; border: 1px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-sm); }
.mimotts-voiceItemHead { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.mimotts-voiceName { font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.mimotts-voiceDate { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.mimotts-voicePrompt {
  margin: 6px 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.mimotts-voiceActions { display: flex; gap: 8px; }
.mimotts-recButtonEmpty { margin: 8px 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mimotts-sampleSave { display: flex; flex-wrap: wrap; gap: 8px; }
.mimotts-sampleSave .mimotts-voiceNameInput { flex: 1 1 160px; }
.mimotts-voiceSaveRow { display: flex; gap: 8px; }
.mimotts-voiceNameInput {
  flex: 1 1 auto; min-width: 0; height: 28px; padding: 0 10px; box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12px;
}
.mimotts-voiceNameInput:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }

/* While a player is open, the message's action strip stays visible even when
   the pointer leaves the row — audio must not fade out mid-playback. The
   selector reads ui-chat's reveal attribute as a progressive enhancement: with
   the attribute absent the rule simply never matches. */
@media (hover: hover) {
  [data-actions-reveal="hover"]:has(.mimotts-open) .actions { opacity: 1; }
}

.mimotts-recordingsPage { display: flex; flex-direction: column; }
.mimotts-recordingsSection {
  margin-top: 20px; padding-top: 16px;
  border-top: 1px solid var(--dsw-alias-border-l2);
}
.mimotts-recordingsTitle { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.mimotts-recordingsHintText { margin: 0 0 12px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.mimotts-recordingsEmpty { margin: 4px 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mimotts-recording { padding: 10px 0; border-top: 1px solid var(--dsw-alias-border-l3); }
.mimotts-recording:first-of-type { border-top: none; }
.mimotts-recordingHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
.mimotts-recordingHead .mimotts-recButton { flex: 0 0 auto; }
.mimotts-recordingText {
  margin: 0; font-size: 13px; line-height: 18px; color: var(--dsw-alias-label-primary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.mimotts-versions { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.mimotts-version { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mimotts-versionAudio { height: 32px; flex: 1 1 200px; min-width: 160px; }
.mimotts-versionMeta { font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mimotts-recButton {
  height: 26px; padding: 0 12px; font-size: 12px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-button-tool-bar-fill); color: var(--dsw-alias-label-primary);
}
.mimotts-recButton:hover:not(:disabled) { background: var(--dsw-alias-button-tool-bar-hover); }
.mimotts-recButton:disabled { opacity: 0.6; cursor: default; }
/* Armed delete: same shape, warning colour, so the second press is obvious. */
.mimotts-confirmArmed {
  color: var(--dsw-alias-label-error);
  border-color: var(--dsw-alias-label-error);
}
`;
		/**
		* Inject the plugin stylesheet into the page.
		* @returns the disposer removing the style tag (HMR-safe: re-injection after a
		* rebuild replaces the tag by its data attribute).
		*/
		function injectStyles() {
			const existing = document.querySelector("style[data-plugin-css=\"dsh-mimotts/styles\"]");
			if (existing !== null) return () => {
				existing.remove();
			};
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-mimotts";
			tag.dataset.pluginCss = "dsh-mimotts/styles";
			tag.textContent = CSS;
			document.head.appendChild(tag);
			return () => {
				tag.remove();
			};
		}
		// src/client/index.ts
		/** Required services (cordis fiber inject); remote.credentials stores the API key. */
		const inject = [
			"slots",
			"locale",
			"configForms",
			"remote",
			"remote.credentials"
		];
		/**
		* Mount the speak entries, the Plugins-page configuration card, and the
		* speech-history settings page.
		* @param ctx - the browser plugin context.
		*/
		function apply(ctx) {
			ctx.effect(() => injectStyles(), "dsh-mimotts: styles");
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-mimotts: dictionaries");
			const t = ctx.locale.bind(NS);
			const controller = new TtsSettingsController(ctx.configForms.get(MIMOTTS_NAMESPACE), async (ref, value) => (await ctx.remote.credentials.set(ref, value)).ok);
			ctx.effect(() => () => {
				controller.dispose();
			}, "dsh-mimotts: settings form");
			ctx.effect(() => ctx.configForms.whileServed([MIMOTTS_NAMESPACE], () => {
				const offCard = ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
					name: "plugins.bundle.config",
					key: MIMOTTS_PACKAGE_KEY,
					locale: NS,
					inject: () => controller.inject()
				}, BundleConfigCard));
				const offPage = ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section",
					id: "mimotts",
					order: 20,
					label: () => t("nav"),
					locale: NS
				}, RecordingsPage));
				return () => {
					offPage();
					offCard();
				};
			}), "dsh-mimotts: plugins-page card and history page");
			ctx.slots.inject("conversation.chat.assistant-actions", () => ctx.slots.register({
				name: "conversation.chat.assistant-actions",
				id: "mimotts",
				order: 20,
				locale: NS,
				inject: () => ({
					hooks: { status: ttsStatusStore() },
					ensureStatus: () => {
						ensureTtsStatus();
					},
					synthesize: requestSpeech
				})
			}, SpeakAction));
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map