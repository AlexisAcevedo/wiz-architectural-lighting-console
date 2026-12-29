/*
 * Behavior tests for Zones UI strip/dialog and multi-bulb custom scene capture/badges.
 */

import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import { createDomEnvironment } from "./dom-harness.js";
import { appState } from "../../ui/js/store.js";
import {
  resetBridgeStateForTests,
  resolveBackendApi,
  setEnvelopeHandler
} from "../../ui/js/bridge-client.js";
import { applyBackendEnvelope, resetUiSyncCache } from "../../ui/js/app.js";
import { bindFixtureEvents, renderFixtureList, renderStageRoomsBar, renderZonesStrip } from "../../ui/js/fixtures.js";
import { renderStageHeaderAndControls } from "../../ui/js/stage-controls.js";
import { bindSceneEvents, openCustomSceneDialog, renderCustomScenesGrid } from "../../ui/js/scenes.js";

function buildZonesDom() {
  const dom = createDomEnvironment({
    elementsById: {
      "status-banner": { tag: "div" },
      "toast-region": { tag: "div" },
      "zone-list": { tag: "div" },
      "fixture-list": { tag: "div" },
      "fixture-count-badge": { tag: "span" },
      "select-all-fixtures": { tag: "input" },
      "open-add-zone-btn": { tag: "button" },
      "zone-dialog": { tag: "dialog" },
      "zone-form": { tag: "form" },
      "zone-dialog-title": { tag: "h2" },
      "zone-id-input": { tag: "input", type: "hidden" },
      "zone-name-input": { tag: "input", type: "text" },
      "zone-bulbs-list": { tag: "div" },
      "zone-bulbs-select-all": { tag: "button" },
      "zone-bulbs-select-none": { tag: "button" },
      "zone-dialog-error": { tag: "p" },
      "zone-submit-btn": { tag: "button" },
      "bulb-rooms-dialog": { tag: "dialog" },
      "bulb-rooms-form": { tag: "form" },
      "bulb-rooms-ip-input": { tag: "input", type: "hidden" },
      "bulb-rooms-subtitle": { tag: "p" },
      "bulb-rooms-list": { tag: "div" },
      "bulb-rooms-create-btn": { tag: "button" },
      "bulb-rooms-submit-btn": { tag: "button" },
      "bulb-rooms-error": { tag: "p" },
      "stage-rooms-bar": { tag: "nav" },
      "stage-bulb-strip": { tag: "div" },
      "target-summary": { tag: "p" },
      "live-state-pill": { tag: "span" },
      "telemetry-meta": { tag: "span" },
      "drawer-pill-label": { tag: "span" },
      "drawer-pill-dot": { tag: "span" },
      "custom-scenes-grid": { tag: "div" },
      "custom-tab-label": { tag: "span" },
      "custom-scene-dialog": { tag: "dialog" },
      "custom-scene-form": { tag: "form" },
      "custom-scene-dialog-title": { tag: "h2" },
      "custom-scene-dialog-subtitle": { tag: "p" },
      "custom-scene-id-input": { tag: "input", type: "hidden" },
      "custom-scene-name-input": { tag: "input", type: "text" },
      "custom-scene-overwrite-row": { tag: "div" },
      "custom-scene-overwrite-checkbox": { tag: "input", type: "checkbox" },
      "custom-scene-multibulb-row": { tag: "div" },
      "custom-scene-multibulb-input": { tag: "input", type: "checkbox" },
      "custom-scene-error": { tag: "p" },
      "custom-scene-submit-btn": { tag: "button" }
    }
  });
  dom.install();
  return dom;
}

describe("Zones UI and Multi-Bulb Custom Scenes (PR 2A.2)", () => {
  let dom;

  beforeEach(() => {
    dom = buildZonesDom();
    resetBridgeStateForTests();
    resetUiSyncCache();
    appState.bulbs = [
      { ip: "192.168.1.10", mac: "aa11", name: "Left Lamp", is_online: true, state: { is_on: true, mode: "rgb", brightness: 80, color: { r: 255, g: 0, b: 0 } } },
      { ip: "192.168.1.11", mac: "aa12", name: "Right Lamp", is_online: true, state: { is_on: true, mode: "temperature", brightness: 50, temperature: 2700 } }
    ];
    appState.selectedIps = ["192.168.1.10", "192.168.1.11"];
    appState.zones = [];
    appState.customScenes = [];
  });

  afterEach(() => {
    resetBridgeStateForTests();
  });

  test("renders zones strip, validates empty bulbs, creates/selects/deletes zones, and captures multi-bulb scenes", async () => {
    const calls = [];
    const zoneObj = { id: "z1", name: "Studio", bulb_ips: ["192.168.1.10", "192.168.1.11"], icon: "room" };
    const multiPreset = {
      id: "p1",
      name: "Dual Mood",
      mode: "rgb",
      brightness: 80,
      color: { r: 255, g: 0, b: 0, hex: "#ff0000" },
      temperature: null,
      built_in_scene_id: null,
      speed: 100,
      is_favorite: false,
      bulb_states: {
        "192.168.1.10": { is_on: true, mode: "rgb", brightness: 80, color: { r: 255, g: 0, b: 0 }, temperature: null, built_in_scene_id: null, speed: 100 },
        "192.168.1.11": { is_on: true, mode: "temperature", brightness: 50, color: null, temperature: 2700, built_in_scene_id: null, speed: 100 }
      }
    };

    dom.window.pywebview = {
      api: {
        save_zone: async (name, ips, id, icon) => {
          calls.push(["save_zone", name, ips, id, icon]);
          return { ok: true, zones: [zoneObj], bulbs: appState.bulbs, selected_ips: appState.selectedIps, error: null };
        },
        select_zone: async (zoneId) => {
          calls.push(["select_zone", zoneId]);
          return { ok: true, zones: [zoneObj], selected_ips: ["192.168.1.10", "192.168.1.11"], error: null };
        },
        delete_zone: async (zoneId) => {
          calls.push(["delete_zone", zoneId]);
          return { ok: true, zones: [], error: null };
        },
        save_custom_scene: async (name, sourceIp, captureAll) => {
          calls.push(["save_custom_scene", name, sourceIp, captureAll]);
          return { ok: true, custom_scenes: [multiPreset], error: null };
        }
      }
    };
    await resolveBackendApi();
    setEnvelopeHandler(applyBackendEnvelope);
    bindFixtureEvents();
    bindSceneEvents({ activateTab: () => {} });

    renderZonesStrip();
    assert.equal(dom.getById("zone-list").children[0].className, "zone-empty");
    assert.equal(dom.getById("stage-rooms-bar").hidden, false);
    assert.ok(dom.getById("stage-rooms-bar").querySelector(".stage-room-add-btn"));

    // Open zone dialog, uncheck all bulbs -> inline error
    dom.getById("open-add-zone-btn").click();
    assert.equal(dom.getById("zone-dialog").open, true);
    dom.getById("zone-name-input").value = "Studio";
    dom.getById("zone-bulbs-list").querySelectorAll("input").forEach((cb) => { cb.checked = false; });
    dom.getById("zone-form").dispatchEvent({ type: "submit" });
    assert.equal(dom.getById("zone-dialog-error").hidden, false);
    assert.equal(calls.length, 0);

    // Check both bulbs and submit
    dom.getById("zone-bulbs-list").querySelectorAll("input").forEach((cb) => { cb.checked = true; });
    dom.getById("zone-form").dispatchEvent({ type: "submit" });
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(calls[0][0], "save_zone");
    assert.deepEqual(calls[0][2], ["192.168.1.10", "192.168.1.11"]);
    assert.equal(dom.getById("zone-dialog").open, false);

    // Selecting and deleting zone via strip
    dom.getById("zone-list").querySelector(".zone-chip-trigger").click();
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(calls[1], ["select_zone", "z1"]);

    // Multi-bulb capture checkbox visible when >= 2 targets and renders badge
    openCustomSceneDialog(null);
    assert.equal(dom.getById("custom-scene-multibulb-row").hidden, false);
    dom.getById("custom-scene-name-input").value = "Dual Mood";
    dom.getById("custom-scene-multibulb-input").checked = true;
    dom.getById("custom-scene-form").dispatchEvent({ type: "submit" });
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(calls[2], ["save_custom_scene", "Dual Mood", "192.168.1.10", true]);

    renderCustomScenesGrid();
    assert.ok(dom.getById("custom-scenes-grid").querySelector(".custom-scene-multibulb-badge"));

    const delButtons = dom.getById("zone-list").querySelectorAll(".zone-chip-action");
    delButtons[1].click();
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(calls[3], ["delete_zone", "z1"]);
  });

  test("fixture cards render room badges + direct assign dialog and empty rooms open edit dialog", async () => {
    const assignCalls = [];
    const emptyZone = { id: "z-empty", name: "PC Room", bulb_ips: [], icon: "room" };
    const livingZone = { id: "z-liv", name: "Living", bulb_ips: ["192.168.1.10"], icon: "room" };
    appState.zones = [emptyZone, livingZone];

    dom.window.pywebview = {
      api: {
        assign_bulb_zones: async (ip, zoneIds) => {
          assignCalls.push([ip, zoneIds]);
          return {
            ok: true,
            zones: [
              { id: "z-empty", name: "PC Room", bulb_ips: [ip], icon: "room" },
              livingZone
            ],
            error: null
          };
        }
      }
    };
    await resolveBackendApi();
    setEnvelopeHandler(applyBackendEnvelope);
    bindFixtureEvents();

    // New room dialog with >=2 bulbs starts unchecked; All/None quick toggles work.
    dom.getById("open-add-zone-btn").click();
    assert.equal(dom.getById("zone-bulbs-list").querySelectorAll("input").every((cb) => !cb.checked), true);
    dom.getById("zone-bulbs-select-all").click();
    assert.equal(dom.getById("zone-bulbs-list").querySelectorAll("input").every((cb) => cb.checked), true);
    dom.getById("zone-bulbs-select-none").click();
    assert.equal(dom.getById("zone-bulbs-list").querySelectorAll("input").every((cb) => !cb.checked), true);
    dom.getById("zone-dialog").close();

    // Empty room chip click opens edit dialog directly.
    renderZonesStrip();
    const emptyRow = dom.getById("zone-list").querySelectorAll(".zone-chip-row")[0];
    assert.ok(emptyRow.className.includes("is-empty"));
    emptyRow.querySelector(".zone-chip-trigger").click();
    assert.equal(dom.getById("zone-dialog").open, true);
    assert.equal(dom.getById("zone-id-input").value, "z-empty");
    dom.getById("zone-dialog").close();

    // Per-bulb room badges + assign dialog save.
    renderFixtureList();
    const cards = dom.getById("fixture-list").querySelectorAll(".fixture-card");
    assert.equal(cards[0].querySelector(".fixture-room-badge").textContent, "Living");
    assert.equal(cards[1].querySelector(".fixture-room-badge").textContent, "T(rooms.noneAssigned)");
    cards[1].querySelector(".btn-assign-rooms").click();
    assert.equal(dom.getById("bulb-rooms-dialog").open, true);
    dom.getById("bulb-rooms-list").querySelectorAll("input")[0].checked = true;
    dom.getById("bulb-rooms-form").dispatchEvent({ type: "submit" });
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(assignCalls, [["192.168.1.11", ["z-empty"]]]);
    assert.equal(dom.getById("bulb-rooms-dialog").open, false);
  });

  test("stage rooms bar shows active room identity, honest mixed telemetry, and per-bulb strip", async () => {
    const calls = [];
    appState.bulbs = [
      { ip: "192.168.1.10", mac: "aa11", name: "Left", module_name: "M1", is_online: true, state: { is_on: true, mode: "rgb", brightness: 80, color: { r: 255, g: 0, b: 0 } } },
      { ip: "192.168.1.11", mac: "aa12", name: "Right", module_name: "M2", is_online: true, state: { is_on: false, mode: "temperature", brightness: 50, temperature: 2700 } }
    ];
    appState.zones = [{ id: "z-studio", name: "Studio", bulb_ips: ["192.168.1.10", "192.168.1.11"], icon: "room" }];
    appState.selectedIps = ["192.168.1.10", "192.168.1.11"];

    dom.window.pywebview = {
      api: {
        select_targets: async (ips) => {
          calls.push(["select_targets", ips]);
          return { ok: true, selected_ips: ips, error: null };
        },
        set_power: async (isOn, bri, ips) => {
          calls.push(["set_power", isOn, ips]);
          return { ok: true, error: null };
        }
      }
    };
    await resolveBackendApi();
    setEnvelopeHandler(applyBackendEnvelope);

    renderStageRoomsBar();
    renderStageHeaderAndControls();

    const bar = dom.getById("stage-rooms-bar");
    assert.equal(bar.hidden, false);
    const roomChip = bar.querySelectorAll(".stage-room-chip")[1];
    assert.equal(roomChip.getAttribute("aria-pressed"), "true");
    assert.ok(dom.getById("drawer-pill-label").textContent.includes("Studio (2)"));
    assert.ok(dom.getById("target-summary").textContent.includes("Studio"));
    assert.equal(dom.getById("live-state-pill").textContent, "T(stage.stateMixed|on=1,total=2)");
    assert.ok(!dom.getById("telemetry-meta").textContent.includes("192.168.1.10"));

    const strip = dom.getById("stage-bulb-strip");
    assert.equal(strip.hidden, false);
    const chips = strip.querySelectorAll(".stage-bulb-chip");
    assert.equal(chips.length, 2);
    chips[1].querySelector(".stage-bulb-toggle").click();
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(calls[0], ["set_power", true, ["192.168.1.11"]]);

    chips[0].querySelector(".stage-bulb-focus").click();
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(calls[1], ["select_targets", ["192.168.1.10"]]);
  });
});
