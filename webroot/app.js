"use strict";

(() => {
  const BRIDGE = "sh /data/adb/modules/Sound_And_Emoji_IOS/bin/action_bridge.sh";
  const LANGUAGE_KEY = "sound-emoji-ios.language";
  const KEYS = new Set([
    "AUTO_PATCH_APPS", "WATCHER_DAEMON", "LOCK_DYNAMIC_FONTS", "DISABLE_GMS_FONTS", "DEBUG_LOG"
  ]);
  const ACTIONS = new Set(["status", "reload-nomount", "patch-apps", "clear-cache", "export-diag"]);
  const strings = {
    vi: {
      heroActive: "Đang hoạt động",
      retry: "Thử lại",
      files: n => `${n} tệp`,
      injected: n => `${n} tệp đang tiêm`,
      loaded: "Đã nạp",
      systemMapped: "Toàn máy",
      autoPatchHelp: "Áp dụng cho Meta & Gboard sau mỗi lần bật máy",
      watcherHelp: "Nên tắt để tiết kiệm pin",
      advancedHelp: "Font động và nhật ký khởi động",
      heroFailed: "Chưa kích hoạt",
      run: "Chạy",
      clean: "Dọn",
      exportButton: "Xuất",
      clearHelp: "Giữ nguyên mô hình giọng nói",
      exportHelp: "Lưu vào Download (đã ẩn module khác)",
      cancel: "Hủy",
      enable: "Xác nhận bật",
      patchedState: "Đã vá",
      skippedState: "Bỏ qua",
      failedState: "Lỗi",
      app_data_unavailable: "Chưa cài hoặc chưa có dữ liệu ứng dụng",
      already_patched: "Font đã được vá trước đó",
      no_font_cache: "Không có font cache cần xử lý",
      font_operation_failed: "Thao tác với tệp font thất bại",
      font_updated: "Đã xử lý font",
      preview: "Xem trước",
      guardBody: "HyperOS có thể ghi đè emoji. Kiểm tra DisableMiFontOverlay và Zygisk.",
      refresh: "Kiểm tra lại",
      reload: "Nạp lại quy tắc NoMount",
      actionsTitle: "Thao tác nhanh",
      patch: "Vá Emoji cho App",
      clear: "Dọn cache Font & Gboard",
      export: "Xuất báo cáo chẩn đoán",
      reportPath: "Đường dẫn báo cáo",
      copy: "Sao chép",
      settingsTitle: "Cài đặt",
      autoPatch: "Tự vá emoji khi khởi động",
      watcher: "Watcher nền",
      advanced: "Nâng cao",
      lockFonts: "Khóa thư mục font động",
      lockFontsHelp: "Đặt chattr +i lên /data/fonts/files",
      gmsFonts: "Tắt font từ Google Play Services",
      gmsFontsHelp: "Ngăn GMS tự tải đè emoji gốc",
      debug: "Ghi log gỡ lỗi khi boot",
      debugHelp: "Chỉ bật khi cần kiểm tra lỗi khởi động",
      pass: "Khớp",
      stock: "Gốc",
      missing: "Thiếu",
      checking: "Đang kiểm tra trên hệ thống",
      statusFailed: "Chưa đọc được trạng thái. Hãy kiểm tra lại.",
      checked: "Đã cập nhật kết quả xác thực.",
      reloaded: "Đã nạp lại NoMount và xác thực emoji, âm thanh.",
      cleared: n => n ? `Đã dọn cache font tại ${n} vị trí.` : "Không có cache font cần dọn.",
      exported: "Đã lưu báo cáo trong Download.",
      mockExported: "Đã tạo đường dẫn báo cáo mẫu trong chế độ xem trước.",
      copied: "Đã sao chép đường dẫn.",
      copyFailed: "Không thể sao chép tự động. Hãy chọn và sao chép đường dẫn.",
      saved: "Đã lưu cài đặt.",
      savedReboot: "Đã lưu cài đặt. Cần khởi động lại để áp dụng.",
      errors: {
        root_required: "Hãy mở module trong KernelSU WebUI.",
        missing_backend: "Thiếu tệp backend của module.",
        unavailable: "Không truy cập được bridge KernelSU.",
        timeout: "Bridge KernelSU phản hồi quá chậm. Hãy kiểm tra lại trạng thái.",
        response: "Bridge không trả dữ liệu hợp lệ.",
        state_unavailable: "Không truy cập được thư mục cấu hình module.",
        busy: "Một thao tác khác đang chạy hoặc không khóa được cấu hình.",
        invalid_command: "Lệnh hoặc tham số không hợp lệ.",
        invalid_key: "Khóa cài đặt không hợp lệ.",
        invalid_value: "Giá trị cài đặt không hợp lệ.",
        module_disabled: "Module đang tắt hoặc đã được đánh dấu gỡ.",
        skip_mount: "NoMount đang bỏ qua module.",
        nomount_unavailable: "Không kết nối được với NoMount.",
        nomount_busy: "NoMount đang bận.",
        unload_failed: "NoMount không gỡ được module.",
        load_failed: "NoMount không nạp được module.",
        verification_failed: "Đã chạy lệnh nạp, nhưng emoji hoặc âm thanh chưa được xác thực.",
        patch_failed: "Một hoặc nhiều thao tác vá font thất bại.",
        cache_failed: "Một hoặc nhiều thao tác dọn cache thất bại.",
        export_failed: "Không lưu được báo cáo vào Download.",
        apply_failed: "Android từ chối thay đổi. Đã giữ cài đặt cũ.",
        save_failed: "Không lưu được cài đặt. Đã hoàn tác thay đổi.",
        rollback_failed: "Thao tác thất bại và có thể chưa hoàn tác hết. Hãy kiểm tra lại trạng thái."
      },
      errorDefault: "Thao tác thất bại."
    },
    en: {
      heroActive: "Active",
      retry: "Retry",
      files: n => `${n} files`,
      injected: n => `${n} files injected`,
      loaded: "Loaded",
      systemMapped: "System-wide",
      autoPatchHelp: "Applies to Meta & Gboard after every boot",
      watcherHelp: "Turn off to save battery",
      advancedHelp: "Dynamic fonts and boot logs",
      heroFailed: "Inactive",
      run: "Run",
      clean: "Clear",
      exportButton: "Export",
      clearHelp: "Keeps voice models",
      exportHelp: "Saves to Download (other modules hidden)",
      cancel: "Cancel",
      enable: "Confirm enable",
      patchedState: "Patched",
      skippedState: "Skipped",
      failedState: "Failed",
      app_data_unavailable: "App or app data unavailable",
      already_patched: "Font already patched",
      no_font_cache: "No font cache to patch",
      font_operation_failed: "Font file operation failed",
      font_updated: "Font processed",
      preview: "Browser preview",
      guardBody: "HyperOS may override emoji. Check DisableMiFontOverlay and Zygisk.",
      refresh: "Verify again",
      reload: "Reload NoMount rules",
      actionsTitle: "Quick actions",
      patch: "Patch App Emoji",
      clear: "Clear Font & Gboard Cache",
      export: "Export diagnostics",
      reportPath: "Report path",
      copy: "Copy",
      settingsTitle: "Settings",
      autoPatch: "Patch app emoji at boot",
      watcher: "Background watcher",
      advanced: "Advanced",
      lockFonts: "Lock the dynamic fonts directory",
      lockFontsHelp: "Applies chattr +i to /data/fonts/files",
      gmsFonts: "Disable Google Play Services fonts",
      gmsFontsHelp: "Stops GMS from replacing the emoji font",
      debug: "Log boot diagnostics",
      debugHelp: "Enable when troubleshooting boot",
      pass: "Match",
      stock: "Stock",
      missing: "Missing",
      checking: "Checking system status",
      statusFailed: "Status is unavailable. Try verifying again.",
      checked: "Verification updated.",
      reloaded: "NoMount reloaded and emoji and audio verified.",
      cleared: n => n ? `Cleared font caches in ${n} location(s).` : "No font caches needed clearing.",
      exported: "Report saved in Download.",
      mockExported: "A sample report path is available in preview mode.",
      copied: "Path copied.",
      copyFailed: "Automatic copy failed. Select and copy the path manually.",
      saved: "Settings saved.",
      savedReboot: "Settings saved. A reboot is required to apply them.",
      errors: {
        root_required: "Open this module from KernelSU WebUI.",
        missing_backend: "The module backend is missing.",
        unavailable: "The KernelSU bridge is unavailable.",
        timeout: "The KernelSU bridge timed out. Check the current status.",
        response: "The bridge returned invalid data.",
        state_unavailable: "The module configuration directory is unavailable.",
        busy: "Another action is running or the configuration lock is unavailable.",
        invalid_command: "The command or its arguments are invalid.",
        invalid_key: "Invalid setting.",
        invalid_value: "Invalid setting value.",
        module_disabled: "The module is disabled or marked for removal.",
        skip_mount: "NoMount is skipping this module.",
        nomount_unavailable: "Could not reach NoMount.",
        nomount_busy: "NoMount is busy.",
        unload_failed: "NoMount could not unload the module.",
        load_failed: "NoMount could not load the module.",
        verification_failed: "Reload ran, but emoji or audio could not be verified.",
        patch_failed: "One or more font patches failed.",
        cache_failed: "One or more cache operations failed.",
        export_failed: "Could not save the report in Download.",
        apply_failed: "Android rejected the change. The previous setting was kept.",
        save_failed: "Could not save the setting. The change was reverted.",
        rollback_failed: "The action failed and may have only partially reverted. Check the current status."
      },
      errorDefault: "The action failed."
    }
  };

  const byId = id => document.getElementById(id);
  const controls = [...document.querySelectorAll("[data-action]")];
  const switches = [...document.querySelectorAll("input[data-key]")];
  let moduleExec;
  let mock = false;
  let language = readLanguage();
  let current = null;
  let revision = 0;
  const pending = new Map();
  let patchResult = null;
  let lastStatusError = null;
  let requestId = 0;
  let toast = null;
  let toastTimer;

  function readLanguage() {
    try {
      return window.localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "vi";
    } catch {
      return "vi";
    }
  }

  function setLanguage(next) {
    language = next;
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // Private or file previews may deny storage.
    }
    renderLanguage();
    render();
    renderToast();
  }

  function renderLanguage() {
    document.documentElement.lang = language;
    for (const element of document.querySelectorAll("[data-t]")) {
      element.textContent = strings[language][element.dataset.t];
    }
    for (const control of document.querySelectorAll("[data-language]")) {
      control.setAttribute("aria-pressed", String(control.dataset.language === language));
    }
    document.querySelector(".refresh").setAttribute("aria-label", strings[language].refresh);
    byId("report-path").setAttribute("aria-label", strings[language].reportPath);
  }

  function formatNumber(value) {
    return Number.isFinite(value) ? value.toLocaleString(language === "vi" ? "vi-VN" : "en-US") : "—";
  }

  function renderVerification() {
    const t = strings[language];
    for (const key of ["emoji", "audio", "sf_pro"]) {
      const check = current?.verification?.[key];
      const state = ["pass", "stock", "missing"].includes(check?.status) ? check.status : "";
      const verdict = byId(`${key}-status`);
      const value = byId(`${key}-value`);
      verdict.dataset.state = state;
      byId(`${key}-dot`).dataset.state = state;
      verdict.textContent = state ? t[state] : "—";
      value.textContent = "—";
      if (!state) continue;

      if (key === "emoji") {
        value.textContent = `${(check.actual_bytes / 1048576).toFixed(1)} MB`;
      } else if (key === "audio") {
        value.textContent = t.files(formatNumber(check.file_count));
        verdict.textContent = `${(check.actual_bytes / 1000).toFixed(2)} KB • ${t[state]}`;
      } else {
        value.textContent = `${formatNumber(check.count)}/${formatNumber(check.expected_count)}`;
        if (state === "pass") verdict.textContent = check.system_mapped ? t.systemMapped : t.loaded;
      }
    }
  }

  function renderPatchResult() {
    byId("patch-result").hidden = !patchResult;
    if (!patchResult) return;
    const t = strings[language];
    const { patched_apps, skipped_apps, failed_apps, elapsed_ms, details } = patchResult;
    const summary = [
      `${t.patchedState} ${formatNumber(patched_apps)}`,
      `${t.skippedState} ${formatNumber(skipped_apps)}`,
      failed_apps ? `${t.failedState} ${formatNumber(failed_apps)}` : "",
      `${formatNumber(elapsed_ms)} ms`
    ];
    byId("patch-summary").textContent = summary.filter(Boolean).join(" • ");
    byId("patch-details").replaceChildren(...details.filter(detail => detail.state === "failed").map(detail => {
      const row = document.createElement("li");
      row.dataset.state = detail.state;
      row.textContent = `${detail.package} · ${t[detail.state + "State"]} · ${t[detail.reason] ?? t.errorDefault}`;
      return row;
    }));
  }

  function renderControls() {
    const engine = current?.metamodule;
    for (const control of controls) {
      const action = control.dataset.action;
      const active = pending.has(action);
      const reloadUnavailable = action === "reload-nomount" && (engine?.type !== "nomount" || engine.skip_mount);
      control.disabled = active || (action === "reload-nomount" && !lastStatusError && reloadUnavailable);
      control.setAttribute("aria-busy", String(active));
    }
    for (const control of switches) {
      const key = control.dataset.key;
      control.disabled = pending.has(key) || !current;
      control.setAttribute("aria-busy", String(pending.has(key)));
      control.checked = (pending.get(key) ?? current?.config?.[key]) === 1;
    }
  }

  function render() {
    const t = strings[language];
    const device = current?.device;
    const engine = current?.metamodule;
    const runtime = current?.runtime;
    const emoji = current?.verification?.emoji;
    const files = engine?.injected_files;
    const active = files > 0 && !engine.skip_mount && emoji?.status === "pass"
      && current.verification.audio?.status === "pass" && current.verification.sf_pro?.status === "pass";
    const driver = engine?.driver_version;
    byId("version").textContent = current?.module_version || "V3.1.1";
    byId("hero-status").dataset.state = lastStatusError || (current && !active) ? "missing" : active ? "pass" : "";
    byId("status-label").textContent = lastStatusError ? t.heroFailed : current ? (active ? t.heroActive : t.heroFailed) : t.checking;
    byId("hero-title").textContent = current ? t.injected(formatNumber(files)) : "";
    byId("status-error").hidden = !lastStatusError;
    const detail = byId("status-detail");
    detail.textContent = lastStatusError?.message ?? "";
    detail.title = detail.textContent;
    byId("guard").hidden = !(device?.is_hyperos && !device.mifont_overlay_disabled && emoji?.status !== "pass");
    byId("reload-row").hidden = engine?.type !== "nomount" && !lastStatusError;
    byId("device-line").textContent = [
      device?.model, device?.android ? `Android ${device.android}` : "",
      engine?.type === "nomount" && driver ? `NoMount v${driver.replace(/^NoMount\s+v?|^v/i, "")}` : "",
      mock ? t.preview : ""
    ].filter(Boolean).join(" • ");
    renderVerification();
    renderPatchResult();
    const pid = byId("watcher-pid");
    pid.hidden = !(runtime?.watcher_running === true && Number.isInteger(runtime.watcher_pid));
    pid.textContent = pid.hidden ? "" : `PID ${runtime.watcher_pid}`;
    renderControls();
  }

  function renderToast() {
    const area = byId("toast");
    area.replaceChildren();
    if (!toast) return;
    const t = strings[language];
    const message = toast.tone === "error" ? (t.errors[toast.key] || toast.value || t.errorDefault) : t[toast.key];
    const item = document.createElement("div");
    item.className = "toast";
    item.dataset.tone = toast.tone;
    item.textContent = typeof message === "function" ? message(toast.value) : message;
    area.append(item);
  }

  function notify(key, value, tone = "info") {
    clearTimeout(toastTimer);
    toast = { key, value, tone };
    renderToast();
    toastTimer = setTimeout(() => {
      toast = null;
      renderToast();
    }, 2500);
  }

  function bridgeError(code, data, errno = "?", detail = code) {
    const line = String(detail).trim().split(/\r?\n/, 1)[0].slice(0, 160);
    return Object.assign(new Error(`errno=${errno} · ${line}`), { code, data });
  }

  function decodeResult(errno, stdout, stderr) {
    let data = stdout;
    let parseError;
    if (typeof stdout === "string") {
      data = null;
      const trimmed = stdout.trim();
      for (const candidate of [trimmed, ...trimmed.split(/\r?\n/).reverse()]) {
        try {
          const parsed = JSON.parse(candidate);
          if (typeof parsed?.ok !== "boolean") continue;
          data = parsed;
          break;
        } catch (error) {
          parseError ??= error.message;
        }
      }
    }
    const diagnostic = stderr?.trim() || data?.message;
    if (typeof data?.ok !== "boolean") {
      throw bridgeError("response", null, errno, diagnostic || parseError || "Missing JSON response");
    }
    if (!data.ok || Number(errno) !== 0) {
      throw bridgeError(data.error || "response", data, errno, diagnostic || data.error || "Command failed");
    }
    return data;
  }

  function decodeReturned(result) {
    if (typeof result === "string") return decodeResult(0, result);
    return decodeResult(result?.errno ?? result?.exitCode ?? result?.code ?? 0,
      result?.stdout ?? result, result?.stderr);
  }

  function executeNative(command) {
    return new Promise((resolve, reject) => {
      const native = window.ksu;
      const name = `__soundEmojiExec_${Date.now()}_${++requestId}`;
      const finish = (error, result) => {
        clearTimeout(timer);
        delete window[name];
        if (error) reject(error);
        else resolve(result);
      };
      const parse = decode => {
        try {
          finish(null, decode());
        } catch (error) {
          finish(error);
        }
      };
      const rejected = error => finish(bridgeError("unavailable", null, error?.errno, error?.message));
      const timer = setTimeout(() => finish(bridgeError("timeout")), 20000);
      window[name] = (errno, stdout, stderr) => parse(() => decodeResult(errno, stdout, stderr));

      let returned;
      try {
        if (typeof native?.exec !== "function") {
          returned = moduleExec(command);
        } else if (native.exec.length === 1) {
          returned = native.exec(command);
        } else {
          try {
            returned = native.exec(command, "{}", name);
          } catch {
            try {
              returned = native.exec(command, name);
            } catch {
              returned = native.exec(command);
            }
          }
          if (returned == null) return;
        }
      } catch (error) {
        rejected(error);
        return;
      }
      Promise.resolve(returned).then(result => parse(() => decodeReturned(result)), rejected);
    });
  }

  const demo = {
    ok: true,
    module_version: "V3.1.1",
    device: {
      model: "25010PN30G", android: "17", api: 37,
      is_hyperos: true, hyperos_version: "OS4.0.1.0.XOAMIXM", mifont_overlay_disabled: false
    },
    metamodule: {
      type: "nomount", driver_version: "23", skip_mount: false,
      has_injectable: true, injected_files: 55, uid_exceptions_count: 0
    },
    verification: {
      emoji: { status: "pass", actual_bytes: 33616744, module_bytes: 33616744, expected_bytes: 33616744 },
      audio: { status: "pass", file_count: 37, actual_bytes: 7921, module_bytes: 7921, expected_bytes: 7921 },
      sf_pro: { status: "pass", count: 16, active_count: 16, module_count: 16, expected_count: 16, system_mapped: false }
    },
    runtime: { watcher_running: false, watcher_pid: null, dynamic_fonts_locked: false },
    config: Object.fromEntries([...KEYS].map(key => [key, 0]))
  };

  async function executeMock(action, key, value) {
    await new Promise(resolve => setTimeout(resolve, 180));
    switch (action) {
      case "status":
        return JSON.parse(JSON.stringify(demo));
      case "reload-nomount":
        demo.metamodule.injected_files = 55;
        demo.verification.emoji.status = "pass";
        demo.verification.emoji.actual_bytes = demo.verification.emoji.expected_bytes;
        Object.assign(demo.verification.sf_pro, { status: "pass", count: 16, active_count: 16 });
        return {
          ok: true, injected_files: 55,
          metamodule: { ...demo.metamodule },
          verification: JSON.parse(JSON.stringify(demo.verification))
        };
      case "set-config":
        demo.config[key] = value;
        if (key === "WATCHER_DAEMON") {
          demo.runtime.watcher_running = value === 1;
          demo.runtime.watcher_pid = value === 1 ? 4242 : null;
        }
        if (key === "LOCK_DYNAMIC_FONTS") demo.runtime.dynamic_fonts_locked = value === 1;
        return { ok: true, key, value, requires_reboot: false, runtime: { ...demo.runtime } };
      case "patch-apps":
        return {
          ok: true, patched_apps: 1, skipped_apps: 1, failed_apps: 0, elapsed_ms: 24,
          details: [
            { package: "com.facebook.katana", state: "patched", reason: "font_updated" },
            { package: "com.instagram.lite", state: "skipped", reason: "app_data_unavailable" }
          ]
        };
      case "clear-cache":
        return { ok: true, cache_targets: 2 };
      case "export-diag": {
        const now = new Date();
        const pad = n => String(n).padStart(2, "0");
        const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
        return { ok: true, path: `/sdcard/Download/Sound_Emoji_IOS_diag_${stamp}.log` };
      }
      default:
        throw bridgeError("invalid_command");
    }
  }

  function request(action, key, value) {
    let args;
    if (action === "set-config" && KEYS.has(key) && (value === 0 || value === 1)) {
      args = `${action} ${key} ${value}`;
    } else if (ACTIONS.has(action)) {
      args = action;
    } else {
      throw bridgeError("invalid_command");
    }
    return mock ? executeMock(action, key, value) : executeNative(`${BRIDGE} ${args}`);
  }

  async function refresh() {
    const requestedRevision = revision;
    const data = await request("status");
    if (!data.device || !data.metamodule || !data.verification || !data.runtime || !data.config) {
      throw bridgeError("response");
    }
    if (requestedRevision === revision) current = data;
    lastStatusError = null;
  }

  function useReloadResult(data) {
    if (data?.verification && data?.metamodule && current) {
      revision++;
      current = { ...current, verification: data.verification, metamodule: data.metamodule };
    }
  }

  async function runAction(action, initial = false) {
    if (pending.has(action)) return;
    pending.set(action, true);
    renderControls();

    try {
      if (action === "status") {
        await refresh();
        if (!initial) notify("checked");
        return;
      }
      const data = await request(action);
      switch (action) {
        case "reload-nomount":
          useReloadResult(data);
          if (lastStatusError || !current) {
            try { await refresh(); } catch (error) { lastStatusError = error; }
          }
          notify("reloaded");
          break;
        case "patch-apps":
          if (!Array.isArray(data.details)) throw bridgeError("response");
          patchResult = data;
          break;
        case "clear-cache":
          notify("cleared", data.cache_targets);
          break;
        case "export-diag":
          if (typeof data.path !== "string" || !data.path) throw bridgeError("response");
          byId("report-path").value = data.path;
          byId("export-result").hidden = false;
          notify(mock ? "mockExported" : "exported");
          break;
      }
    } catch (error) {
      if (action === "status") lastStatusError = error;
      if (action === "patch-apps" && Array.isArray(error.data?.details)) patchResult = error.data;
      if (action === "reload-nomount") {
        useReloadResult(error.data);
        if (!error.data?.verification) {
          try { await refresh(); } catch (statusError) { lastStatusError = statusError; }
        }
      }
      notify(error.code, error.message, "error");
    } finally {
      pending.delete(action);
      render();
    }
  }

  function confirmSetting(key) {
    const dialog = byId("confirm");
    if (dialog.open) return Promise.resolve(false);
    const t = strings[language];
    const lock = key === "LOCK_DYNAMIC_FONTS";
    byId("confirm-title").textContent = lock ? t.lockFonts : t.gmsFonts;
    byId("confirm-help").textContent = lock ? t.lockFontsHelp : t.gmsFontsHelp;
    dialog.returnValue = "";
    return new Promise(resolve => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "enable"), { once: true });
      dialog.showModal();
    });
  }

  async function changeSetting(control) {
    const key = control.dataset.key;
    const previous = current?.config?.[key] === 1;
    if (!current || pending.has(key)) {
      renderControls();
      return;
    }
    const value = Number(control.checked);
    if (value && (key === "LOCK_DYNAMIC_FONTS" || key === "DISABLE_GMS_FONTS")) {
      control.checked = previous;
      if (!await confirmSetting(key)) return;
    }
    pending.set(key, value);
    renderControls();
    try {
      const reply = await request("set-config", key, value);
      if (reply.key !== key || reply.value !== value) throw bridgeError("response");
      revision++;
      current.config[key] = value;
      if (reply.runtime) {
        if (key === "WATCHER_DAEMON") {
          current.runtime.watcher_pid = reply.runtime.watcher_pid;
          current.runtime.watcher_running = reply.runtime.watcher_running;
        }
        if (key === "LOCK_DYNAMIC_FONTS") current.runtime.dynamic_fonts_locked = reply.runtime.dynamic_fonts_locked;
      }
      notify(reply.requires_reboot ? "savedReboot" : "saved");
    } catch (error) {
      notify(error.code, error.message, "error");
    } finally {
      pending.delete(key);
      render();
    }
  }

  async function copyPath() {
    const field = byId("report-path");
    if (!field.value) return;
    try {
      await window.navigator.clipboard.writeText(field.value);
      notify("copied");
    } catch {
      field.focus();
      field.select();
      try {
        if (document.execCommand("copy")) {
          notify("copied");
          return;
        }
      } catch {
        // Keep the path selected for manual copy.
      }
      notify("copyFailed", null, "error");
    }
  }

  for (const control of document.querySelectorAll("[data-language]")) {
    control.addEventListener("click", () => setLanguage(control.dataset.language));
  }
  byId("copy").addEventListener("click", copyPath);
  for (const control of controls) {
    control.addEventListener("click", () => runAction(control.dataset.action));
  }
  for (const control of switches) {
    control.addEventListener("change", () => changeSetting(control));
  }

  renderLanguage();
  render();
  async function initialize() {
    if (typeof window.ksu?.exec !== "function") {
      try {
        ({ exec: moduleExec } = await import("kernelsu"));
      } catch {
        // An ordinary browser can preview the UI with sample data.
      }
      mock = !window.ksu && typeof moduleExec !== "function";
    }
    await runAction("status", true);
  }

  initialize();
})();
