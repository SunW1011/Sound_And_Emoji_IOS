"use strict";

(() => {
  const BRIDGE = "sh /data/adb/modules/Sound_And_Emoji_IOS/bin/action_bridge.sh";
  const GITHUB_URL = "https://github.com/SunW1011/Sound_And_Emoji_IOS";
  const LANGUAGE_KEY = "sound-emoji-ios.language";
  const SVG_NS = "http://www.w3.org/2000/svg";

  const BINARY_KEYS = new Set([
    "AUTO_PATCH_APPS",
    "WATCHER_DAEMON",
    "LOCK_META_EMOJI",
    "LOCK_DYNAMIC_FONTS",
    "DISABLE_GMS_FONTS",
    "DEBUG_LOG"
  ]);
  const V32_OPTIONAL_KEYS = new Set(["META_PATCH_MODE", "LOCK_META_EMOJI"]);
  const META_MODES = new Set(["replace", "dummy"]);
  const ACTIONS = new Set([
    "status",
    "reload-nomount",
    "patch-apps",
    "clear-cache",
    "export-diag"
  ]);

  const NON_META_CACHE_PKGS = new Set([
    "com.google.android.inputmethod.latin",
    "com.google.android.apps.messaging"
  ]);

  const PACKAGE_LABELS = {
    "com.facebook.orca": "Messenger",
    "com.facebook.katana": "Facebook",
    "com.facebook.lite": "FB Lite",
    "com.facebook.mlite": "Messenger Lite",
    "com.facebook.aura": "Facebook Aura",
    "com.instagram.android": "Instagram",
    "com.instagram.lite": "Instagram Lite",
    "com.whatsapp": "WhatsApp",
    "com.whatsapp.w4b": "WhatsApp Business",
    "com.google.android.inputmethod.latin": "Gboard",
    "com.google.android.apps.messaging": "Messages"
  };

  const strings = {
    vi: {
      heroActive: "Đang hoạt động",
      heroError: "Lỗi",
      checking: "Đang kiểm tra…",
      preview: "Xem trước",
      refresh: "Kiểm tra lại",
      retry: "Thử lại",
      statusFailed: "Không đọc được trạng thái",
      guardBody: "HyperOS có thể ghi đè emoji. Hãy kiểm tra DisableMiFontOverlay và Zygisk.",
      files: n => `${n} tệp`,
      injected: n => `${n} tệp đang tiêm`,
      pass: "Khớp",
      stock: "Gốc",
      missing: "Thiếu",
      loaded: "Đã nạp",
      systemMapped: "Toàn máy",
      reload: "Nạp lại quy tắc NoMount",
      metaSectionTitle: "Ứng dụng Meta & Messenger",
      metaStatusTitle: "Trạng thái ứng dụng Meta",
      patchNow: "Vá ngay",
      metaModeTitle: "Chế độ vá Meta",
      metaModeAria: "Chế độ vá ứng dụng Meta",
      modeReplaceDesc: "Chép trực tiếp tệp 32 MB vào app",
      modeDummyDesc: "Tệp rỗng ép app dùng font hệ thống",
      lockMeta: "Khóa tệp chống tải đè",
      lockMetaHelp: "Đặt chattr +i chỉ trên FacebookEmoji.ttf (tự gỡ khi xóa module)",
      metaChecking: "Đang kiểm tra ứng dụng Meta…",
      metaFallback: "Meta, Gboard & Messenger • Bấm Vá ngay để đồng bộ",
      metaNone: "Chưa phát hiện ứng dụng Meta nào được cài",
      metaAllLocked: (p, i) => `Đã vá ${p}/${i} • Đã khóa chống tải đè`,
      metaPartialLocked: (p, i, l) => `Đã vá ${p}/${i} • Đã khóa ${l}/${i}`,
      metaAllUnlocked: (p, i) => `Đã vá ${p}/${i} • Chưa bật khóa tệp`,
      metaWarnUnpatched: (p, i) => `Đã vá ${p}/${i} • Còn ứng dụng dùng font gốc`,
      metaWarnJunk: (p, i, j) => `Đã vá ${p}/${i} • Phát hiện ${j} thư mục rác`,
      metaWarnBoth: (p, i, j) => `Đã vá ${p}/${i} • Còn app gốc & ${j} thư mục rác`,
      appStockSub: size => `Bản gốc ${size}`,
      appMissingSub: "Chưa có tệp emoji",
      selinuxOk: "SELinux OK",
      selinuxWarn: "SELinux lỗi",
      lockedLabel: "Đã khóa chống tải đè (chattr +i)",
      details: "Chi tiết",
      hideDetails: "Thu gọn",
      patchedState: "Đã vá",
      stockState: "Gốc",
      missingState: "Thiếu",
      skippedState: "Bỏ qua",
      failedState: "Lỗi",
      cleanedJunk: n => `Dọn ${n} thư mục rác`,
      maintTitle: "Bảo trì",
      clear: "Dọn cache Font & Gboard",
      clearHelp: "Giữ nguyên mô hình giọng nói & dọn rác Meta",
      clean: "Dọn",
      export: "Xuất báo cáo chẩn đoán",
      exportHelp: "Lưu vào Download (OPSEC: đã ẩn module khác)",
      exportButton: "Xuất",
      reportPath: "Đường dẫn báo cáo",
      copy: "Sao chép",
      settingsTitle: "Cài đặt",
      autoPatch: "Tự vá emoji khi khởi động",
      autoPatchHelp: "Áp dụng cho Meta & Gboard sau mỗi lần bật máy",
      watcher: "Watcher nền",
      watcherHelp: "Nên tắt để tiết kiệm pin",
      advanced: "Nâng cao",
      advancedHelp: "Font động, GMS & nhật ký gỡ lỗi",
      lockFonts: "Khóa thư mục font động",
      lockFontsHelp: "chattr +i /data/fonts/files",
      lockFontsConfirm: "Đặt thuộc tính bất biến (chattr +i) lên /data/fonts/files để chặn Android tự cập nhật font emoji. Bạn có thể tắt lại bất kỳ lúc nào.",
      gmsFonts: "Tắt font Google Play Services",
      gmsFontsHelp: "Ngăn GMS ghi đè emoji",
      gmsFontsConfirm: "Tắt dịch vụ tải font của Google Play Services để ngăn tự ghi đè emoji gốc. Dịch vụ sẽ tự khôi phục khi bạn tắt tùy chọn này hoặc gỡ module.",
      debug: "Ghi log gỡ lỗi khi boot",
      debugHelp: "Chỉ bật khi cần kiểm tra lỗi",
      cancel: "Hủy",
      enable: "Xác nhận bật",
      checked: "Đã cập nhật trạng thái hệ thống.",
      reloaded: "Đã nạp lại NoMount và xác thực tài nguyên.",
      patchedDone: "Đã hoàn tất vá emoji ứng dụng Meta.",
      cleared: n => n ? `Đã dọn cache tại ${n} vị trí.` : "Không có cache cần dọn.",
      exported: "Đã lưu báo cáo vào Download.",
      mockExported: "Đã tạo đường dẫn báo cáo mẫu (chế độ xem trước).",
      copied: "Đã sao chép đường dẫn.",
      githubCopied: "Đã sao chép liên kết GitHub.",
      copyFailed: "Không thể sao chép tự động. Hãy chọn thủ công.",
      saved: "Đã lưu cài đặt.",
      savedReboot: "Đã lưu cài đặt. Cần khởi động lại máy để áp dụng.",
      reasons: {
        ok: "Thành công",
        font_updated: "Đã vá font iOS",
        already_patched: "Font đã được vá trước đó",
        dummy_applied: "Đã áp dụng Dummy 0B",
        no_emoji_target: "Chưa có tệp FacebookEmoji.ttf (hãy mở app trước)",
        app_data_unavailable: "Chưa cài hoặc chưa có dữ liệu ứng dụng",
        not_installed: "Chưa cài ứng dụng",
        no_font_cache: "Không có font cache cần xử lý",
        font_operation_failed: "Thao tác tệp font thất bại",
        locked_immutable: "Đang khóa chống tải đè (chattr +i)",
        selinux_failed: "Không đặt được nhãn SELinux MCS",
        chattr_failed: "Không đặt được thuộc tính chattr +i"
      },
      errors: {
        root_required: "Hãy mở module trong KernelSU WebUI.",
        missing_backend: "Thiếu tệp backend của module.",
        unavailable: "Không kết nối được bridge KernelSU.",
        timeout: "Bridge KernelSU phản hồi quá chậm. Hãy thử kiểm tra lại.",
        response: "Bridge trả về dữ liệu không hợp lệ.",
        state_unavailable: "Không truy cập được thư mục cấu hình module.",
        busy: "Một thao tác khác đang chạy. Vui lòng thử lại sau.",
        invalid_command: "Lệnh hoặc tham số không hợp lệ.",
        invalid_key: "Backend hiện tại chưa hỗ trợ khóa cài đặt này.",
        invalid_value: "Giá trị cài đặt không hợp lệ.",
        module_disabled: "Module đang tắt hoặc được đánh dấu gỡ.",
        skip_mount: "NoMount đang bỏ qua module này.",
        nomount_unavailable: "Không kết nối được với NoMount.",
        nomount_busy: "NoMount đang bận xử lý tác vụ khác.",
        unload_failed: "NoMount không gỡ được module.",
        load_failed: "NoMount không nạp được module.",
        verification_failed: "Đã nạp lại nhưng emoji hoặc âm thanh chưa khớp.",
        patch_failed: "Một hoặc nhiều ứng dụng vá thất bại.",
        cache_failed: "Một hoặc nhiều thao tác dọn cache thất bại.",
        export_failed: "Không lưu được báo cáo vào Download.",
        apply_failed: "Android từ chối thay đổi. Đã hoàn tác cài đặt.",
        save_failed: "Không lưu được cấu hình. Đã hoàn tác thay đổi.",
        rollback_failed: "Thao tác lỗi và chưa hoàn tác trọn vẹn. Hãy kiểm tra lại trạng thái.",
        unlock_failed: "Đã tắt khóa tệp nhưng chưa gỡ chattr +i hết. Hãy thử lại.",
        chattr_failed: "Không thay đổi được khóa tệp chattr +i.",
        selinux_failed: "Không khôi phục được ngữ cảnh SELinux."
      },
      errorDefault: "Thao tác thất bại."
    },
    en: {
      heroActive: "Active",
      heroError: "Error",
      checking: "Checking…",
      preview: "Preview",
      refresh: "Verify again",
      retry: "Retry",
      statusFailed: "Unable to read status",
      guardBody: "HyperOS may override emoji. Check DisableMiFontOverlay and Zygisk.",
      files: n => `${n} files`,
      injected: n => `${n} files injected`,
      pass: "Match",
      stock: "Stock",
      missing: "Missing",
      loaded: "Loaded",
      systemMapped: "System-wide",
      reload: "Reload NoMount rules",
      metaSectionTitle: "Meta Apps & Messenger",
      metaStatusTitle: "Meta apps status",
      patchNow: "Patch now",
      metaModeTitle: "Meta patch mode",
      metaModeAria: "Meta app patch mode",
      modeReplaceDesc: "Copies the 32 MB iOS font directly into the app",
      modeDummyDesc: "Zero-byte file forces apps to use the system font",
      lockMeta: "Lock file against overwrite",
      lockMetaHelp: "Sets chattr +i on FacebookEmoji.ttf only (auto-removed on uninstall)",
      metaChecking: "Checking Meta apps…",
      metaFallback: "Meta, Gboard & Messenger • Tap Patch now to sync",
      metaNone: "No supported Meta apps installed",
      metaAllLocked: (p, i) => `Patched ${p}/${i} • Locked against overwrite`,
      metaPartialLocked: (p, i, l) => `Patched ${p}/${i} • ${l}/${i} locked`,
      metaAllUnlocked: (p, i) => `Patched ${p}/${i} • File lock off`,
      metaWarnUnpatched: (p, i) => `Patched ${p}/${i} • Stock emoji detected`,
      metaWarnJunk: (p, i, j) => `Patched ${p}/${i} • ${j} junk dir(s) detected`,
      metaWarnBoth: (p, i, j) => `Patched ${p}/${i} • Stock apps & ${j} junk dir(s)`,
      appStockSub: size => `Stock ${size}`,
      appMissingSub: "No emoji file yet",
      selinuxOk: "SELinux OK",
      selinuxWarn: "SELinux error",
      lockedLabel: "Locked against overwrite (chattr +i)",
      details: "Details",
      hideDetails: "Hide",
      patchedState: "Patched",
      stockState: "Stock",
      missingState: "Missing",
      skippedState: "Skipped",
      failedState: "Failed",
      cleanedJunk: n => `Cleaned ${n} junk`,
      maintTitle: "Maintenance",
      clear: "Clear Font & Gboard Cache",
      clearHelp: "Keeps voice models & cleans Meta junk",
      clean: "Clear",
      export: "Export diagnostics",
      exportHelp: "Saves to Download (OPSEC: hides other modules)",
      exportButton: "Export",
      reportPath: "Report path",
      copy: "Copy",
      settingsTitle: "Settings",
      autoPatch: "Patch emoji on boot",
      autoPatchHelp: "Applies to Meta & Gboard after every reboot",
      watcher: "Background watcher",
      watcherHelp: "Turn off to save battery",
      advanced: "Advanced",
      advancedHelp: "Dynamic fonts, GMS & debug log",
      lockFonts: "Lock dynamic fonts directory",
      lockFontsHelp: "chattr +i /data/fonts/files",
      lockFontsConfirm: "Applies the immutable flag (chattr +i) to /data/fonts/files so Android cannot overwrite the emoji font. You can disable this anytime.",
      gmsFonts: "Disable Google Play Services fonts",
      gmsFontsHelp: "Stops GMS from overriding emoji",
      gmsFontsConfirm: "Disables Google Play Services font update components to prevent stock emoji restoration. Components are restored when turned off or uninstalled.",
      debug: "Write boot debug log",
      debugHelp: "Enable only when troubleshooting",
      cancel: "Cancel",
      enable: "Confirm enable",
      checked: "System status updated.",
      reloaded: "NoMount reloaded and assets verified.",
      patchedDone: "Meta app emoji patch complete.",
      cleared: n => n ? `Cleared cache in ${n} location(s).` : "No font caches needed clearing.",
      exported: "Report saved to Download.",
      mockExported: "Sample report path ready in preview mode.",
      copied: "Path copied.",
      githubCopied: "GitHub link copied.",
      copyFailed: "Automatic copy failed. Select and copy manually.",
      saved: "Settings saved.",
      savedReboot: "Settings saved. Reboot required to apply.",
      reasons: {
        ok: "OK",
        font_updated: "iOS font patched",
        already_patched: "Already patched",
        dummy_applied: "Dummy 0B applied",
        no_emoji_target: "No FacebookEmoji.ttf yet (open app first)",
        app_data_unavailable: "App not installed or data unavailable",
        not_installed: "App not installed",
        no_font_cache: "No font cache to process",
        font_operation_failed: "Font file operation failed",
        locked_immutable: "Locked immutable (chattr +i)",
        selinux_failed: "Failed to set SELinux MCS label",
        chattr_failed: "Failed to set chattr +i attribute"
      },
      errors: {
        root_required: "Open this module from KernelSU WebUI.",
        missing_backend: "Module backend script is missing.",
        unavailable: "KernelSU bridge is unavailable.",
        timeout: "KernelSU bridge timed out. Please verify again.",
        response: "Bridge returned invalid data.",
        state_unavailable: "Module config directory is unavailable.",
        busy: "Another action is in progress. Please try again.",
        invalid_command: "Invalid command or arguments.",
        invalid_key: "Current backend does not support this setting.",
        invalid_value: "Invalid setting value.",
        module_disabled: "Module is disabled or marked for removal.",
        skip_mount: "NoMount is skipping this module.",
        nomount_unavailable: "Could not reach NoMount.",
        nomount_busy: "NoMount is busy.",
        unload_failed: "NoMount could not unload the module.",
        load_failed: "NoMount could not load the module.",
        verification_failed: "Reload finished, but emoji or audio verification failed.",
        patch_failed: "One or more app patches failed.",
        cache_failed: "One or more cache operations failed.",
        export_failed: "Could not save diagnostic report to Download.",
        apply_failed: "Android rejected the change. Previous setting restored.",
        save_failed: "Could not save configuration. Changes reverted.",
        rollback_failed: "Action failed and rollback was incomplete. Refresh status.",
        unlock_failed: "File lock disabled, but some fonts could not be unlocked. Retry.",
        chattr_failed: "Failed to change chattr +i file lock.",
        selinux_failed: "Failed to restore SELinux context."
      },
      errorDefault: "Action failed."
    }
  };

  const byId = id => document.getElementById(id);
  const actionButtons = [...document.querySelectorAll("[data-action]")];
  const toggleSwitches = [...document.querySelectorAll("input[data-key]")];
  const modeButtons = [...document.querySelectorAll("[data-mode]")];

  let moduleExec = null;
  let mock = false;
  let language = readLanguage();
  let current = null;
  let revision = 0;
  const pending = new Map();
  let patchResult = null;
  let patchDetailsOpen = false;
  let lastStatusError = null;
  let requestId = 0;
  let toastState = null;
  let toastTimer = null;

  function readLanguage() {
    try {
      return window.localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "vi";
    } catch {
      return "vi";
    }
  }

  function setLanguage(next) {
    if (next !== "vi" && next !== "en") return;
    language = next;
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // Restricted WebViews or private previews may deny storage access.
    }
    renderLanguage();
    render();
    renderToast();
  }

  function renderLanguage() {
    const t = strings[language];
    document.documentElement.lang = language;
    for (const element of document.querySelectorAll("[data-t]")) {
      const text = t[element.dataset.t];
      if (typeof text === "string") element.textContent = text;
    }
    byId("lang-seg").dataset.index = language === "en" ? "1" : "0";
    for (const control of document.querySelectorAll("[data-language]")) {
      control.setAttribute("aria-pressed", String(control.dataset.language === language));
    }
    document.querySelector(".refresh").setAttribute("aria-label", t.refresh);
    byId("meta-mode-seg").setAttribute("aria-label", t.metaModeAria);
    byId("report-path").setAttribute("aria-label", t.reportPath);
  }

  function formatNumber(value) {
    return Number.isFinite(value) ? value.toLocaleString(language === "vi" ? "vi-VN" : "en-US") : "—";
  }

  function formatByteSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "—";
    if (bytes === 0) return "Dummy 0 B";
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${bytes} B`;
  }

  function hasConfigKey(key) {
    return Boolean(current?.config && Object.prototype.hasOwnProperty.call(current.config, key));
  }

  function getBinaryConfig(key) {
    if (pending.has(key)) return pending.get(key) === 1;
    return Number(current?.config?.[key]) === 1;
  }

  function getMetaMode() {
    const val = pending.has("META_PATCH_MODE") ? pending.get("META_PATCH_MODE") : current?.config?.META_PATCH_MODE;
    return val === "dummy" ? "dummy" : "replace";
  }

  function createLockSvg(label) {
    const wrap = document.createElement("span");
    wrap.className = "lock-icon";
    wrap.title = label;
    wrap.setAttribute("aria-label", label);

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "13");
    svg.setAttribute("height", "13");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.1");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "5");
    rect.setAttribute("y", "11");
    rect.setAttribute("width", "14");
    rect.setAttribute("height", "10");
    rect.setAttribute("rx", "2.5");

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");

    svg.append(rect, path);
    wrap.append(svg);
    return wrap;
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
        value.textContent = Number.isFinite(check.actual_bytes)
          ? `${(check.actual_bytes / 1048576).toFixed(1)} MB`
          : "—";
      } else if (key === "audio") {
        const count = Number.isFinite(check.file_count) ? check.file_count : (state === "missing" ? 0 : 37);
        value.textContent = t.files(formatNumber(count));
        const kb = Number.isFinite(check.actual_bytes) ? `${(check.actual_bytes / 1000).toFixed(2)} KB` : "—";
        verdict.textContent = `${kb} • ${t[state]}`;
      } else {
        const activeCount = Number.isFinite(check.active_count) ? check.active_count : check.count;
        const expectedCount = Number.isFinite(check.expected_count) ? check.expected_count : 16;
        value.textContent = `${formatNumber(activeCount)}/${formatNumber(expectedCount)}`;
        if (state === "pass") {
          verdict.textContent = check.system_mapped ? t.systemMapped : t.loaded;
        }
      }
    }
  }

  function renderMetaSection() {
    const t = strings[language];
    const summaryEl = byId("meta-summary");
    const listEl = byId("meta-apps-list");
    const meta = current?.meta_apps;

    // Mode segmented control & dynamic description
    const mode = getMetaMode();
    const modeSeg = byId("meta-mode-seg");
    modeSeg.dataset.index = mode === "dummy" ? "1" : "0";
    byId("meta-mode-desc").textContent = mode === "dummy" ? t.modeDummyDesc : t.modeReplaceDesc;

    if (!current) {
      summaryEl.textContent = t.metaChecking;
      summaryEl.dataset.tone = "";
      listEl.hidden = true;
      listEl.replaceChildren();
      return;
    }

    if (!meta || !Array.isArray(meta.apps)) {
      summaryEl.textContent = t.metaFallback;
      summaryEl.dataset.tone = "";
      listEl.hidden = true;
      listEl.replaceChildren();
      return;
    }

    const installedApps = meta.apps.filter(app => app && app.installed === true);
    const installedCount = Number.isFinite(meta.installed_count) ? meta.installed_count : installedApps.length;
    const patchedCount = Number.isFinite(meta.patched_count)
      ? meta.patched_count
      : installedApps.filter(a => a.state === "patched").length;
    const lockedCount = Number.isFinite(meta.locked_count)
      ? meta.locked_count
      : installedApps.filter(a => a.locked === true).length;
    const junkCount = Number.isFinite(meta.junk_dirs_count) ? meta.junk_dirs_count : 0;

    const hasUnpatched = installedCount > 0 && (
      patchedCount < installedCount ||
      installedApps.some(app => app.state === "stock" || app.state === "missing")
    );

    if (installedCount === 0) {
      summaryEl.textContent = t.metaNone;
      summaryEl.dataset.tone = "";
    } else if (hasUnpatched && junkCount > 0) {
      summaryEl.textContent = t.metaWarnBoth(formatNumber(patchedCount), formatNumber(installedCount), formatNumber(junkCount));
      summaryEl.dataset.tone = "warn";
    } else if (hasUnpatched) {
      summaryEl.textContent = t.metaWarnUnpatched(formatNumber(patchedCount), formatNumber(installedCount));
      summaryEl.dataset.tone = "warn";
    } else if (junkCount > 0) {
      summaryEl.textContent = t.metaWarnJunk(formatNumber(patchedCount), formatNumber(installedCount), formatNumber(junkCount));
      summaryEl.dataset.tone = "warn";
    } else if (lockedCount >= installedCount) {
      summaryEl.textContent = t.metaAllLocked(formatNumber(patchedCount), formatNumber(installedCount));
      summaryEl.dataset.tone = "ok";
    } else if (lockedCount > 0) {
      summaryEl.textContent = t.metaPartialLocked(formatNumber(patchedCount), formatNumber(installedCount), formatNumber(lockedCount));
      summaryEl.dataset.tone = "ok";
    } else {
      summaryEl.textContent = t.metaAllUnlocked(formatNumber(patchedCount), formatNumber(installedCount));
      summaryEl.dataset.tone = "";
    }

    if (installedApps.length === 0) {
      listEl.hidden = true;
      listEl.replaceChildren();
      return;
    }

    listEl.hidden = false;
    const rows = installedApps.map(app => {
      const row = document.createElement("div");
      row.className = "meta-app-row";

      const info = document.createElement("div");
      info.className = "meta-app-info";

      const name = document.createElement("span");
      name.className = "meta-app-name";
      name.textContent = app.label || PACKAGE_LABELS[app.package] || app.package;

      const sub = document.createElement("span");
      sub.className = "meta-app-sub";
      const sizeStr = app.mode_detected === "dummy" ? "Dummy 0 B" : formatByteSize(app.size_bytes);
      if (app.state === "patched") {
        if (app.selinux_mcs_ok === false) {
          sub.textContent = `${sizeStr} • ${t.selinuxWarn}`;
          sub.dataset.warn = "true";
        } else if (app.selinux_mcs_ok === true) {
          sub.textContent = `${sizeStr} • ${t.selinuxOk}`;
        } else {
          sub.textContent = sizeStr;
        }
      } else if (app.state === "stock") {
        sub.textContent = t.appStockSub(sizeStr);
      } else {
        sub.textContent = t.appMissingSub;
      }

      info.append(name, sub);

      const right = document.createElement("div");
      right.className = "meta-app-right";

      const stateKey = ["patched", "stock", "missing"].includes(app.state) ? app.state : "missing";
      const badge = document.createElement("span");
      badge.className = "state-badge";
      badge.dataset.state = stateKey;
      badge.textContent = t[`${stateKey}State`];
      right.append(badge);

      if (app.locked === true) {
        right.append(createLockSvg(t.lockedLabel));
      }

      row.append(info, right);
      return row;
    });

    listEl.replaceChildren(...rows);
  }

  function renderPatchResult() {
    const wrap = byId("patch-result");
    wrap.hidden = !patchResult;
    if (!patchResult) return;

    const t = strings[language];
    const patched = Number.isFinite(patchResult.patched_apps) ? patchResult.patched_apps : 0;
    const skipped = Number.isFinite(patchResult.skipped_apps) ? patchResult.skipped_apps : 0;
    const failed = Number.isFinite(patchResult.failed_apps) ? patchResult.failed_apps : 0;
    const cleaned = Number.isFinite(patchResult.cleaned_junk_dirs) ? patchResult.cleaned_junk_dirs : null;
    const ms = Number.isFinite(patchResult.duration_ms)
      ? patchResult.duration_ms
      : (Number.isFinite(patchResult.elapsed_ms) ? patchResult.elapsed_ms : null);

    wrap.dataset.tone = failed > 0 ? "error" : "ok";

    const parts = [
      `${t.patchedState} ${formatNumber(patched)}`,
      `${t.skippedState} ${formatNumber(skipped)}`,
      failed > 0 ? `${t.failedState} ${formatNumber(failed)}` : "",
      cleaned !== null ? t.cleanedJunk(formatNumber(cleaned)) : "",
      ms !== null ? `${formatNumber(ms)} ms` : ""
    ];
    byId("patch-summary").textContent = parts.filter(Boolean).join(" • ");

    const details = Array.isArray(patchResult.details) ? patchResult.details : [];
    const toggleBtn = byId("patch-details-toggle");
    const listEl = byId("patch-details");

    toggleBtn.hidden = details.length === 0;
    toggleBtn.setAttribute("aria-expanded", String(patchDetailsOpen));
    toggleBtn.querySelector("span").textContent = patchDetailsOpen ? t.hideDetails : t.details;
    listEl.hidden = !patchDetailsOpen || details.length === 0;

    const items = details.map(detail => {
      const li = document.createElement("li");
      li.className = "patch-detail-item";
      const dState = ["patched", "skipped", "failed"].includes(detail.state) ? detail.state : "skipped";
      li.dataset.state = dState;

      const copy = document.createElement("div");
      copy.className = "patch-detail-copy";

      const title = document.createElement("span");
      title.className = "patch-detail-title";
      const label = detail.label || PACKAGE_LABELS[detail.package] || detail.package;
      const userSuffix = detail.user_id != null && String(detail.user_id) !== "0"
        ? ` (User ${detail.user_id})`
        : "";
      title.textContent = `${label}${userSuffix}`;
      copy.append(title);

      if (detail.package && detail.package !== label) {
        const pkg = document.createElement("span");
        pkg.className = "patch-detail-pkg";
        pkg.textContent = detail.package;
        copy.append(pkg);
      }

      const rawReason = typeof detail.reason === "string" ? detail.reason.trim() : "";
      const localizedReason = rawReason ? (t.reasons[rawReason] || rawReason) : "";
      const isMetaFontPkg = !NON_META_CACHE_PKGS.has(detail.package);
      const metaBits = [];
      if (isMetaFontPkg && dState === "patched" && Number.isFinite(detail.size_bytes)) {
        metaBits.push(formatByteSize(detail.size_bytes));
      }
      if (isMetaFontPkg && dState === "patched" && detail.selinux_mcs_ok === false) {
        metaBits.push(t.selinuxWarn);
      }
      if (localizedReason && (dState !== "patched" || rawReason !== "ok" || metaBits.length === 0)) {
        metaBits.push(localizedReason);
      }

      if (metaBits.length > 0) {
        const reason = document.createElement("span");
        reason.className = "patch-detail-reason";
        reason.textContent = metaBits.join(" • ");
        copy.append(reason);
      }

      const right = document.createElement("div");
      right.className = "patch-detail-right";

      const badge = document.createElement("span");
      badge.className = "state-badge";
      badge.dataset.state = dState;
      badge.textContent = t[`${dState}State`];
      right.append(badge);

      if (detail.locked === true) {
        right.append(createLockSvg(t.lockedLabel));
      }

      li.append(copy, right);
      return li;
    });

    listEl.replaceChildren(...items);
  }

  function renderControls() {
    const engine = current?.metamodule;

    for (const control of actionButtons) {
      const action = control.dataset.action;
      const busy = pending.has(action);
      if (action === "status") {
        control.disabled = busy;
      } else if (action === "reload-nomount") {
        const unavailable = Boolean(current) && !lastStatusError && (engine?.type !== "nomount" || engine?.skip_mount);
        control.disabled = busy || unavailable;
      } else {
        control.disabled = busy || !current;
      }
      control.setAttribute("aria-busy", String(busy));
    }

    const modePending = pending.has("META_PATCH_MODE");
    const modeSupported = hasConfigKey("META_PATCH_MODE");
    const activeMode = getMetaMode();
    const modeSeg = byId("meta-mode-seg");
    modeSeg.setAttribute("aria-busy", String(modePending));
    modeSeg.dataset.disabled = String(!current || !modeSupported);
    for (const btn of modeButtons) {
      btn.disabled = modePending || !current || !modeSupported;
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === activeMode));
    }

    for (const control of toggleSwitches) {
      const key = control.dataset.key;
      const busy = pending.has(key);
      const supported = !V32_OPTIONAL_KEYS.has(key) || hasConfigKey(key);
      control.disabled = busy || !current || !supported;
      control.setAttribute("aria-busy", String(busy));
      control.checked = getBinaryConfig(key);
    }
  }

  function render() {
    const t = strings[language];
    const device = current?.device;
    const engine = current?.metamodule;
    const runtime = current?.runtime;
    const emoji = current?.verification?.emoji;
    const audio = current?.verification?.audio;
    const sfPro = current?.verification?.sf_pro;

    const files = engine?.injected_files;
    const isActive = Boolean(
      current &&
      Number.isFinite(files) && files > 0 &&
      !engine.skip_mount &&
      emoji?.status === "pass" &&
      audio?.status === "pass" &&
      sfPro?.status === "pass"
    );

    byId("version").textContent = current?.module_version || "V3.2.0";
    byId("preview-badge").hidden = !mock;

    const statusPill = byId("hero-status");
    const statusLabel = byId("status-label");
    if (lastStatusError) {
      statusPill.dataset.state = "error";
      statusLabel.textContent = t.heroError;
    } else if (!current) {
      statusPill.dataset.state = "loading";
      statusLabel.textContent = t.checking;
    } else if (isActive) {
      statusPill.dataset.state = "pass";
      statusLabel.textContent = t.heroActive;
    } else {
      statusPill.dataset.state = "error";
      statusLabel.textContent = t.heroError;
    }

    byId("hero-title").textContent = current ? t.injected(formatNumber(files)) : "";

    const driverRaw = typeof engine?.driver_version === "string" ? engine.driver_version.trim() : "";
    const driverClean = driverRaw.replace(/^NoMount\s+v?|^v/i, "");
    const engineTag = engine?.type === "nomount" && driverClean
      ? `NoMount v${driverClean}`
      : (engine?.type === "nomount" ? "NoMount" : "");

    byId("device-line").textContent = [
      device?.model,
      device?.android ? `Android ${device.android}` : "",
      engineTag
    ].filter(Boolean).join(" • ");

    byId("status-error").hidden = !lastStatusError;
    const detail = byId("status-detail");
    detail.textContent = lastStatusError?.message ?? "";
    detail.title = detail.textContent;

    byId("guard").hidden = !(
      device?.is_hyperos === true &&
      device.mifont_overlay_disabled !== true &&
      emoji?.status !== "pass"
    );

    byId("reload-row").hidden = !(engine?.type === "nomount" || Boolean(lastStatusError));

    renderVerification();
    renderMetaSection();
    renderPatchResult();

    const pid = byId("watcher-pid");
    const showPid = runtime?.watcher_running === true && Number.isInteger(runtime.watcher_pid);
    pid.hidden = !showPid;
    pid.textContent = showPid ? `PID ${runtime.watcher_pid}` : "";

    renderControls();
  }

  function renderToast() {
    const area = byId("toast");
    area.replaceChildren();
    if (!toastState) return;
    const t = strings[language];
    const template = toastState.tone === "error"
      ? (t.errors[toastState.key] || toastState.value || t.errorDefault)
      : t[toastState.key];
    const item = document.createElement("div");
    item.className = "toast";
    item.dataset.tone = toastState.tone;
    item.textContent = typeof template === "function" ? template(toastState.value) : (template || t.errorDefault);
    area.append(item);
  }

  function notify(key, value, tone = "info") {
    clearTimeout(toastTimer);
    toastState = { key, value, tone };
    renderToast();
    toastTimer = setTimeout(() => {
      toastState = null;
      renderToast();
    }, 2600);
  }

  function bridgeError(code, data, errno = "?", detail = code) {
    const line = String(detail || code).trim().split(/\r?\n/, 1)[0].slice(0, 180);
    return Object.assign(new Error(`errno=${errno} · ${line}`), { code, data, errno });
  }

  function decodeResult(errno, stdout, stderr) {
    let data = stdout;
    let parseError;
    if (typeof stdout === "string") {
      data = null;
      const trimmed = stdout.trim();
      for (const candidate of [trimmed, ...trimmed.split(/\r?\n/).reverse()]) {
        if (!candidate) continue;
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
    const diagnostic = (typeof stderr === "string" ? stderr.trim() : "") || data?.message;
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
    return decodeResult(
      result?.errno ?? result?.exitCode ?? result?.code ?? 0,
      result?.stdout ?? result,
      result?.stderr
    );
  }

  function executeNative(command) {
    return new Promise((resolve, reject) => {
      const native = window.ksu;
      const callbackName = `__soundEmojiExec_${Date.now()}_${++requestId}`;
      const finish = (error, result) => {
        clearTimeout(timer);
        delete window[callbackName];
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
      const timer = setTimeout(() => finish(bridgeError("timeout", null, "ETIMEDOUT", "Timed out")), 20000);
      window[callbackName] = (errno, stdout, stderr) => parse(() => decodeResult(errno, stdout, stderr));

      let returned;
      try {
        if (typeof native?.exec !== "function") {
          returned = moduleExec(command);
        } else if (native.exec.length === 1) {
          returned = native.exec(command);
        } else {
          try {
            returned = native.exec(command, "{}", callbackName);
          } catch {
            try {
              returned = native.exec(command, callbackName);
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

  /* ========================================================================
     Interactive Browser Preview Mock (V3.2.0 Contract)
     ======================================================================== */
  const demo = {
    ok: true,
    module_version: "V3.2.0",
    device: {
      model: "25010PN30G",
      android: "17",
      api: 37,
      is_hyperos: true,
      hyperos_version: "OS4.0.1.0.XOAMIXM",
      mifont_overlay_disabled: false
    },
    metamodule: {
      type: "nomount",
      driver_version: "23",
      skip_mount: false,
      has_injectable: true,
      injected_files: 55,
      rule_count: 55,
      rules_available: true,
      uid_exceptions_count: 0
    },
    verification: {
      emoji: { status: "pass", actual_bytes: 33616744, expected_bytes: 33616744 },
      audio: { status: "pass", file_count: 37, actual_bytes: 7921, expected_bytes: 7921, path: "/product/media/audio/ui/Lock.ogg" },
      sf_pro: { status: "pass", active_count: 16, expected_count: 16, system_mapped: false }
    },
    meta_apps: {
      installed_count: 3,
      patched_count: 2,
      locked_count: 2,
      junk_dirs_count: 1,
      apps: [
        {
          package: "com.facebook.orca",
          label: "Messenger",
          installed: true,
          state: "patched",
          mode_detected: "replace",
          size_bytes: 33616744,
          locked: true,
          selinux_mcs_ok: true
        },
        {
          package: "com.facebook.katana",
          label: "Facebook",
          installed: true,
          state: "patched",
          mode_detected: "replace",
          size_bytes: 33616744,
          locked: true,
          selinux_mcs_ok: true
        },
        {
          package: "com.facebook.lite",
          label: "FB Lite",
          installed: true,
          state: "stock",
          mode_detected: "none",
          size_bytes: 3040870,
          locked: false,
          selinux_mcs_ok: true
        },
        {
          package: "com.instagram.android",
          label: "Instagram",
          installed: false,
          state: "not_installed",
          mode_detected: "none",
          size_bytes: 0,
          locked: false,
          selinux_mcs_ok: true
        }
      ]
    },
    runtime: {
      watcher_running: false,
      watcher_pid: null,
      dynamic_fonts_locked: false
    },
    config: {
      AUTO_PATCH_APPS: 0,
      WATCHER_DAEMON: 0,
      META_PATCH_MODE: "replace",
      LOCK_META_EMOJI: 1,
      LOCK_DYNAMIC_FONTS: 0,
      DISABLE_GMS_FONTS: 0,
      DEBUG_LOG: 0
    }
  };

  function recomputeDemoMetaCounts() {
    const installed = demo.meta_apps.apps.filter(a => a.installed);
    demo.meta_apps.installed_count = installed.length;
    demo.meta_apps.patched_count = installed.filter(a => a.state === "patched").length;
    demo.meta_apps.locked_count = installed.filter(a => a.locked).length;
  }

  async function executeMock(action, key, value) {
    await new Promise(resolve => setTimeout(resolve, 200));
    switch (action) {
      case "status":
        return JSON.parse(JSON.stringify(demo));
      case "reload-nomount":
        demo.metamodule.injected_files = 55;
        demo.verification.emoji.status = "pass";
        demo.verification.emoji.actual_bytes = demo.verification.emoji.expected_bytes;
        demo.verification.audio.status = "pass";
        demo.verification.sf_pro.status = "pass";
        demo.verification.sf_pro.active_count = 16;
        return {
          ok: true,
          injected_files: 55,
          metamodule: { ...demo.metamodule },
          verification: JSON.parse(JSON.stringify(demo.verification))
        };
      case "set-config":
        demo.config[key] = value;
        if (key === "WATCHER_DAEMON") {
          demo.runtime.watcher_running = value === 1;
          demo.runtime.watcher_pid = value === 1 ? 4242 : null;
        }
        if (key === "LOCK_DYNAMIC_FONTS") {
          demo.runtime.dynamic_fonts_locked = value === 1;
        }
        if (key === "LOCK_META_EMOJI") {
          for (const app of demo.meta_apps.apps) {
            if (app.installed && app.state === "patched") {
              app.locked = value === 1;
            }
          }
          recomputeDemoMetaCounts();
        }
        return {
          ok: true,
          key,
          value,
          requires_reboot: false,
          runtime: { ...demo.runtime },
          meta_apps: JSON.parse(JSON.stringify(demo.meta_apps))
        };
      case "patch-apps": {
        const mode = demo.config.META_PATCH_MODE;
        const shouldLock = demo.config.LOCK_META_EMOJI === 1;
        const targetBytes = mode === "dummy" ? 0 : 33616744;
        const cleanedJunk = demo.meta_apps.junk_dirs_count;
        demo.meta_apps.junk_dirs_count = 0;

        let patchedCount = 0;
        let skippedCount = 0;
        const details = demo.meta_apps.apps.map(app => {
          if (!app.installed) {
            skippedCount++;
            return {
              package: app.package,
              label: app.label,
              state: "skipped",
              size_bytes: 0,
              locked: false,
              selinux_mcs_ok: true,
              reason: "not_installed"
            };
          }
          app.state = "patched";
          app.mode_detected = mode;
          app.size_bytes = targetBytes;
          app.locked = shouldLock;
          app.selinux_mcs_ok = true;
          patchedCount++;
          return {
            package: app.package,
            label: app.label,
            state: "patched",
            size_bytes: targetBytes,
            locked: shouldLock,
            selinux_mcs_ok: true,
            reason: "ok"
          };
        });
        recomputeDemoMetaCounts();

        return {
          ok: true,
          mode,
          locked: shouldLock,
          patched_apps: patchedCount,
          skipped_apps: skippedCount,
          failed_apps: 0,
          cleaned_junk_dirs: cleanedJunk,
          duration_ms: 480,
          details,
          meta_apps: JSON.parse(JSON.stringify(demo.meta_apps))
        };
      }
      case "clear-cache":
        demo.meta_apps.junk_dirs_count = 0;
        return { ok: true, cache_targets: 3 };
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
    if (action === "set-config") {
      if (BINARY_KEYS.has(key) && (value === 0 || value === 1)) {
        args = `set-config ${key} ${value}`;
      } else if (key === "META_PATCH_MODE" && META_MODES.has(value)) {
        args = `set-config ${key} ${value}`;
      } else {
        throw bridgeError("invalid_command");
      }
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
    if (requestedRevision === revision) {
      current = data;
    }
    lastStatusError = null;
  }

  async function silentRefresh() {
    const requestedRevision = revision;
    try {
      const data = await request("status");
      if (data.device && data.metamodule && data.verification && data.runtime && data.config) {
        if (requestedRevision === revision) {
          current = data;
          render();
        }
      }
    } catch {
      // Non-fatal background sync after a successful mutation.
    }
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
            try { await refresh(); } catch (err) { lastStatusError = err; }
          }
          notify("reloaded");
          break;

        case "patch-apps":
          if (!Array.isArray(data.details)) throw bridgeError("response");
          patchResult = data;
          patchDetailsOpen = Number(data.failed_apps) > 0;
          if (data.meta_apps && current) {
            revision++;
            current = { ...current, meta_apps: data.meta_apps };
          } else {
            await silentRefresh();
          }
          if (Number(data.failed_apps) > 0) {
            notify("patch_failed", null, "error");
          } else {
            notify("patchedDone");
          }
          break;

        case "clear-cache":
          if (current?.meta_apps?.junk_dirs_count > 0) {
            await silentRefresh();
          }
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
      if (action === "status") {
        lastStatusError = error;
      }
      if (action === "patch-apps" && Array.isArray(error.data?.details)) {
        patchResult = error.data;
        patchDetailsOpen = true;
        if (error.data.meta_apps && current) {
          revision++;
          current = { ...current, meta_apps: error.data.meta_apps };
        } else {
          silentRefresh();
        }
      }
      if (action === "reload-nomount") {
        useReloadResult(error.data);
        if (!error.data?.verification) {
          try { await refresh(); } catch (statusErr) { lastStatusError = statusErr; }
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
    const isLock = key === "LOCK_DYNAMIC_FONTS";
    byId("confirm-title").textContent = isLock ? t.lockFonts : t.gmsFonts;
    byId("confirm-help").textContent = isLock ? t.lockFontsConfirm : t.gmsFontsConfirm;
    dialog.returnValue = "";
    return new Promise(resolve => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "enable"), { once: true });
      dialog.showModal();
    });
  }

  async function commitConfig(key, value) {
    pending.set(key, value);
    render();
    try {
      const reply = await request("set-config", key, value);
      const valueMatch = key === "META_PATCH_MODE"
        ? reply.value === value
        : Number(reply.value) === value;
      if (reply.key !== key || !valueMatch) throw bridgeError("response");

      revision++;
      current.config[key] = value;

      if (reply.runtime) {
        if (key === "WATCHER_DAEMON") {
          current.runtime.watcher_pid = reply.runtime.watcher_pid;
          current.runtime.watcher_running = reply.runtime.watcher_running;
        }
        if (key === "LOCK_DYNAMIC_FONTS") {
          current.runtime.dynamic_fonts_locked = reply.runtime.dynamic_fonts_locked;
        }
      }

      if (reply.meta_apps) {
        current.meta_apps = reply.meta_apps;
      } else if (key === "LOCK_META_EMOJI" && current.meta_apps) {
        silentRefresh();
      }

      notify(reply.requires_reboot ? "savedReboot" : "saved");
    } catch (error) {
      if (error.code === "unlock_failed") {
        silentRefresh();
      }
      notify(error.code, error.message, "error");
    } finally {
      pending.delete(key);
      render();
    }
  }

  async function changeSwitchSetting(control) {
    const key = control.dataset.key;
    const previous = Number(current?.config?.[key]) === 1;
    if (!current || pending.has(key)) {
      renderControls();
      return;
    }
    const nextValue = control.checked ? 1 : 0;
    if (nextValue === 1 && (key === "LOCK_DYNAMIC_FONTS" || key === "DISABLE_GMS_FONTS")) {
      control.checked = previous;
      if (!await confirmSetting(key)) return;
    }
    await commitConfig(key, nextValue);
  }

  async function changeMetaMode(nextMode) {
    if (!META_MODES.has(nextMode) || !current || !hasConfigKey("META_PATCH_MODE")) return;
    if (pending.has("META_PATCH_MODE") || getMetaMode() === nextMode) return;
    await commitConfig("META_PATCH_MODE", nextMode);
  }

  async function copyText(text, fallbackInput = null) {
    if (!text) return false;
    try {
      await window.navigator.clipboard.writeText(text);
      return true;
    } catch {
      if (fallbackInput) {
        fallbackInput.focus();
        fallbackInput.select();
        try {
          if (document.execCommand("copy")) return true;
        } catch {
          // Keep text selected for manual copy.
        }
      } else {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.append(temp);
        temp.select();
        let copied = false;
        try {
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        }
        temp.remove();
        if (copied) return true;
      }
      return false;
    }
  }

  async function copyPath() {
    const field = byId("report-path");
    if (!field.value) return;
    const ok = await copyText(field.value, field);
    notify(ok ? "copied" : "copyFailed", null, ok ? "info" : "error");
  }

  /* ========================================================================
     Event Bindings
     ======================================================================== */
  for (const control of document.querySelectorAll("[data-language]")) {
    control.addEventListener("click", () => setLanguage(control.dataset.language));
  }

  for (const control of actionButtons) {
    control.addEventListener("click", () => runAction(control.dataset.action));
  }

  for (const control of modeButtons) {
    control.addEventListener("click", () => changeMetaMode(control.dataset.mode));
  }

  for (const control of toggleSwitches) {
    control.addEventListener("change", () => changeSwitchSetting(control));
  }

  byId("patch-details-toggle").addEventListener("click", () => {
    patchDetailsOpen = !patchDetailsOpen;
    renderPatchResult();
  });

  byId("copy").addEventListener("click", copyPath);

  byId("github-link").addEventListener("click", async event => {
    if (!mock) {
      event.preventDefault();
      const copied = await copyText(GITHUB_URL);
      try {
        window.open(GITHUB_URL, "_blank", "noopener,noreferrer");
      } catch {
        // Embedded WebView may disallow popups; clipboard copy handles it.
      }
      if (copied) notify("githubCopied");
    }
  });

  // Dismiss bottom sheet when tapping backdrop outside dialog box.
  const confirmDialog = byId("confirm");
  confirmDialog.addEventListener("click", event => {
    if (event.target === confirmDialog) {
      confirmDialog.close("cancel");
    }
  });

  renderLanguage();
  render();

  async function initialize() {
    if (typeof window.ksu?.exec !== "function") {
      try {
        ({ exec: moduleExec } = await import("kernelsu"));
      } catch {
        // Standard browser preview falls back to interactive V3.2.0 mock mode.
      }
      mock = !window.ksu && typeof moduleExec !== "function";
    }
    await runAction("status", true);
  }

  initialize();
})();
