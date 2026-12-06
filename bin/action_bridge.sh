#!/system/bin/sh

# Keep tool output and Android command diagnostics out of the API response.
exec 3>&1 >/dev/null 2>&1
MODDIR=$(CDPATH= cd -P "${0%/*}/.." && pwd -P) || MODDIR=

encode_json_string() {
    # Common property values need no escaping.
    case "$1" in
        *[!a-zA-Z0-9._/\ -]*) ;;
        *) JSON_STRING=\"$1\"; return ;;
    esac
    encoded=$(printf '%s.' "$1" | LC_ALL=C awk '
        BEGIN {
            ORS = ""
            printf "\""
            for (i = 1; i < 32; i++) controls[sprintf("%c", i)] = sprintf("\\u%04x", i)
        }
        function encode(line, i, c) {
            for (i = 1; i <= length(line); i++) {
                c = substr(line, i, 1)
                if (c == "\"" || c == "\\") printf "\\%s", c
                else if (c in controls) printf "%s", controls[c]
                else printf "%s", c
            }
        }
        NR > 1 {
            if (NR > 2) printf "\\n"
            encode(previous)
        }
        { previous = $0 }
        END {
            if (NR > 1) printf "\\n"
            encode(substr(previous, 1, length(previous)-1))
            printf "\""
        }') || encoded=
    JSON_STRING=${encoded:-'""'}
}

json_string() {
    encode_json_string "$1"
    printf '%s' "$JSON_STRING"
}

fail() {
    printf '{"ok":false,"error":%s,"message":%s}\n' "$(json_string "$1")" "$(json_string "$2")" >&3
    exit 1
}

[ -n "$MODDIR" ] && [ -r "$MODDIR/lib/common.sh" ] || fail missing_backend 'Backend files could not be loaded.'
. "$MODDIR/lib/common.sh" || fail missing_backend 'Backend files could not be loaded.'
[ "$(id -u)" = 0 ] || fail root_required 'Run this action in KernelSU WebUI.'

require_mutation_lock() {
    state_init || fail state_unavailable 'The private configuration directory is unavailable.'
    lock_wait || fail busy 'Another module action is running or the action lock is unavailable.'
}

diag_temp=
trap '[ -z "$diag_temp" ] || rm -f "$diag_temp"; exec 8>&- 9>&-' 0
trap 'exit 1' HUP INT TERM

prepare_verification_json() {
    encode_json_string "$AUDIO_ACTIVE/ui/Lock.ogg"
    emoji_json='{"status":"'$EMOJI_STATUS'","actual_bytes":'$EMOJI_ACTIVE_BYTES',"module_bytes":'$EMOJI_MODULE_BYTES',"expected_bytes":'$EMOJI_BYTES'}'
    audio_json='{"status":"'$AUDIO_STATUS'","actual_bytes":'$AUDIO_ACTIVE_BYTES',"module_bytes":'$AUDIO_MODULE_BYTES',"expected_bytes":'$LOCK_BYTES',"file_count":'$AUDIO_FILE_COUNT',"path":'$JSON_STRING'}'
    sf_json='{"status":"'$SF_STATUS'","count":'$SF_COUNT',"active_count":'$SF_ACTIVE_COUNT',"module_count":'$SF_MODULE_COUNT',"expected_count":16,"system_mapped":'$SF_SYSTEM_MAPPED'}'
    verification_json='{"emoji":'$emoji_json',"audio":'$audio_json',"sf_pro":'$sf_json'}'
}

prepare_metamodule_json() {
    rules_available=false
    [ -z "$RULE_LIST" ] || rules_available=true
    encode_json_string "$DRIVER_VERSION"
    metamodule_json='{"type":"'$ENGINE_TYPE'","driver_version":'$JSON_STRING',"skip_mount":'$SKIP_MOUNT',"has_injectable":'$HAS_INJECTABLE
    metamodule_json=$metamodule_json',"injected_files":'$INJECTED_FILES',"rule_count":'$RULE_COUNT',"rules_available":'$rules_available',"uid_exceptions_count":'$UID_EXCEPTIONS'}'
}

meta_status_json() {
    status_installed=0 status_patched=0 status_locked=0 status_apps=
    meta_sweep_junk count || true
    for status_pkg in $META_STATUS_PACKAGES; do
        app_installed=false app_state=not_installed app_mode=none app_size=0
        app_locked=false app_mcs=false app_has_font=false app_has_stock=false
        for status_user in /data/user/*; do
            user_id_valid "${status_user##*/}" || continue
            status_dir=$status_user/$status_pkg
            safe_dir "$status_dir" || continue
            app_installed=true
            for status_sub in $META_FONT_DIRS; do
                font_status=$(
                    meta_enter "$status_dir" "$status_sub" || exit 1
                    [ -f ./FacebookEmoji.ttf ] && [ ! -L ./FacebookEmoji.ttf ] || exit 1
                    status_ctx=$(meta_context_for "$status_sub")
                    meta_inspect ./FacebookEmoji.ttf "$status_ctx"
                    printf '%s %s %s %s' "$META_MODE" "$META_SIZE" "$META_LOCKED" "$META_MCS"
                ) || continue
                read -r status_mode status_size status_lock status_mcs <<FONT
$font_status
FONT
                if [ "$app_has_font" = false ]; then
                    app_has_font=true
                    app_mode=$status_mode app_size=$status_size app_locked=$status_lock app_mcs=$status_mcs
                fi
                if [ "$status_mode" = stock ]; then
                    app_has_stock=true app_mode=stock app_size=$status_size
                fi
                [ "$status_lock" = true ] || app_locked=false
                [ "$status_mcs" = true ] || app_mcs=false
            done
        done
        if [ "$app_installed" = true ]; then
            status_installed=$((status_installed + 1))
            app_state=missing
            if [ "$app_has_stock" = true ]; then
                app_state=stock
            elif [ "$app_has_font" = true ]; then
                app_state=patched
                status_patched=$((status_patched + 1))
            fi
            if [ "$app_locked" = true ]; then status_locked=$((status_locked + 1)); fi
        fi
        app_label=$(json_string "$(meta_app_label "$status_pkg")")
        status_apps="$status_apps${status_apps:+,}"'{"package":"'"$status_pkg"'","label":'"$app_label"',"installed":'"$app_installed"',"state":"'"$app_state"'","mode_detected":"'"$app_mode"'","size_bytes":'"$app_size"',"locked":'"$app_locked"',"selinux_mcs_ok":'"$app_mcs"'}'
    done
    printf '{"installed_count":%s,"patched_count":%s,"locked_count":%s,"junk_dirs_count":%s,"apps":[%s]}' \
        "$status_installed" "$status_patched" "$status_locked" "$META_JUNK_COUNT" "$status_apps"
}

status_snapshot() {
    config_load
    device_info
    nm_snapshot "${1-}"
    verify_assets
    detected_pid=null running_json=false locked_json=false
    if [ -f "$WATCHER_FILE" ] && detected_pid=$(watcher_pid); then
        running_json=true
    else
        detected_pid=null
    fi
    if dynamic_fonts_locked; then locked_json=true; fi
    version=
    if [ -r "$MODDIR/module.prop" ]; then
        while IFS= read -r module_line; do
            case "$module_line" in version=*) version=${module_line#version=}; break ;; esac
        done < "$MODDIR/module.prop" || :
    fi
    api=$ANDROID_API
    case "$api" in ''|0[0-9]*|*[!0-9]*) api=null ;; esac
    encode_json_string "$version"; json_version=$JSON_STRING
    encode_json_string "$DEVICE_MODEL"; json_model=$JSON_STRING
    encode_json_string "$ANDROID_VERSION"; json_android=$JSON_STRING
    encode_json_string "$HYPEROS_VERSION"; json_hyperos=$JSON_STRING
    prepare_metamodule_json
    prepare_verification_json
    printf '%s%s%s%s%s%s%s\n' \
        '{"ok":true,"module_version":'"$json_version" \
        ',"device":{"model":'"$json_model"',"android":'"$json_android"',"api":'"$api"',"is_hyperos":'"$IS_HYPEROS"',"hyperos_version":'"$json_hyperos"',"mifont_overlay_disabled":'"$MIFONT_DISABLED"'}' \
        ',"metamodule":'"$metamodule_json" \
        ',"verification":'"$verification_json" \
        ',"meta_apps":'"$(meta_status_json)" \
        ',"runtime":{"watcher_running":'"$running_json"',"watcher_pid":'"$detected_pid"',"dynamic_fonts_locked":'"$locked_json"'}' \
        ',"config":{"AUTO_PATCH_APPS":'"$AUTO_PATCH_APPS"',"WATCHER_DAEMON":'"$WATCHER_DAEMON"',"META_PATCH_MODE":"'"$META_PATCH_MODE"'","LOCK_META_EMOJI":'"$LOCK_META_EMOJI"',"LOCK_DYNAMIC_FONTS":'"$LOCK_DYNAMIC_FONTS"',"DISABLE_GMS_FONTS":'"$DISABLE_GMS_FONTS"',"DEBUG_LOG":'"$DEBUG_LOG"'}}'
}

apply_flag() {
    case "$1:$2" in
        WATCHER_DAEMON:*) watcher_apply "$2" ;;
        LOCK_DYNAMIC_FONTS:*) dynamic_fonts_apply "$2" ;;
        DISABLE_GMS_FONTS:1) gms_disable ;;
        DISABLE_GMS_FONTS:0) gms_restore ;;
        *) return 0 ;;
    esac
}

set_config() {
    cfg_name=$1 cfg_requested=$2
    case "$cfg_name" in
        META_PATCH_MODE)
            case "$cfg_requested" in replace|dummy) ;; *) fail invalid_value 'Use replace or dummy.' ;; esac
            cfg_value_json=$(json_string "$cfg_requested")
            ;;
        AUTO_PATCH_APPS|WATCHER_DAEMON|LOCK_META_EMOJI|LOCK_DYNAMIC_FONTS|DISABLE_GMS_FONTS|DEBUG_LOG)
            case "$cfg_requested" in 0|1) ;; *) fail invalid_value 'Use 0 or 1.' ;; esac
            cfg_value_json=$cfg_requested
            ;;
        *) fail invalid_key 'Unknown configuration key.' ;;
    esac
    require_mutation_lock
    config_load
    # Indirect access uses only the validated configuration names.
    eval 'cfg_previous=$'"$cfg_name"
    if [ "$cfg_previous" != "$cfg_requested" ] || [ ! -f "$CONFIG_FILE" ]; then
        if ! apply_flag "$cfg_name" "$cfg_requested"; then
            apply_flag "$cfg_name" "$cfg_previous" ||
                fail rollback_failed 'The change failed and the previous runtime state could not be fully restored.'
            fail apply_failed 'Android rejected the change. The previous configuration was kept.'
        fi
        export "$cfg_name=$cfg_requested"
        if ! config_save; then
            apply_flag "$cfg_name" "$cfg_previous" ||
                fail rollback_failed 'The configuration could not be saved and runtime rollback failed.'
            fail save_failed 'The configuration could not be saved. Runtime changes were reverted.'
        fi
    fi
    if [ "$cfg_name:$cfg_requested" = LOCK_META_EMOJI:0 ] && ! restore_meta_fonts unlock; then
        fail unlock_failed 'LOCK_META_EMOJI=0 was saved, but some fonts could not be unlocked. Run this action again to retry.'
    fi
    cfg_pid=$(watcher_pid) || cfg_pid=null
    cfg_running=false cfg_locked=false
    [ "$cfg_pid" = null ] || cfg_running=true
    if dynamic_fonts_locked; then cfg_locked=true; fi
    printf '{"ok":true,"key":"%s","value":%s,"requires_reboot":false,"runtime":{"watcher_running":%s,"watcher_pid":%s,"dynamic_fonts_locked":%s}}\n' \
        "$cfg_name" "$cfg_value_json" "$cfg_running" "$cfg_pid" "$cfg_locked" >&3
}

reload_nomount() {
    require_mutation_lock
    module_enabled "$MODDIR" || fail module_disabled 'The module is disabled or marked for removal.'
    [ ! -e "$MODDIR/skip_mount" ] || fail skip_mount 'NoMount is skipping this module.'
    nm_find || fail nomount_unavailable 'The NoMount binary was not found.'
    "$NM" version >/dev/null || fail nomount_unavailable 'The NoMount driver did not respond.'
    nm_injection_lock || fail nomount_busy 'NoMount is processing another operation.'
    "$NM" module unload "$MODDIR" || fail unload_failed 'NoMount could not unload this module.'
    "$NM" module load "$MODDIR" || fail load_failed 'NoMount could not load this module.'
    nm_snapshot
    verify_assets
    reload_ok=false
    if [ "$INJECTED_FILES" -gt 0 ] && [ "$EMOJI_STATUS" = pass ] && [ "$AUDIO_STATUS" = pass ]; then
        reload_ok=true
    fi
    {
        printf '{"ok":%s,' "$reload_ok"
        if [ "$reload_ok" = false ]; then
            printf '"error":"verification_failed","message":"NoMount returned success, but active assets are not verified.",'
        fi
        printf '"injected_files":%s,"metamodule":' "$INJECTED_FILES"
        prepare_metamodule_json
        prepare_verification_json
        printf '%s,"verification":%s}\n' "$metamodule_json" "$verification_json"
    } >&3
    [ "$reload_ok" = true ] || exit 1
}

export_diag() {
    require_mutation_lock
    download=/sdcard/Download
    mkdir -p "$download" || fail export_failed 'Download is unavailable.'
    stamp=$(date '+%Y%m%d_%H%M%S') || fail export_failed 'Could not read the date.'
    report=$download/Sound_Emoji_IOS_diag_$stamp.log
    diag_temp=$(mktemp "$STATE_DIR/.diag.XXXXXX") || fail export_failed 'Could not prepare the report.'
    if ! {
        printf 'Sound_And_Emoji_IOS diagnostic\nAuthor: SentinelData x SunW1011\nRepository: https://github.com/SunW1011/Sound_And_Emoji_IOS\nTimestamp: %s\n\n[status and byte verification]\n' "$stamp"
        status_snapshot diagnostic
        printf '\n[NoMount binary]\n%s\n' "${NM:-unavailable}"
        printf '\n[nm module list --json --only=Sound_And_Emoji_IOS]\n'
        if [ "$MODULE_RECORD_FOUND" = true ]; then
            printf '[{"modId":"%s","skipMount":%s,"hasInjectable":%s,"fileCount":%s}]\n' \
                "$MODULE_ID" "$SKIP_MOUNT" "$HAS_INJECTABLE" "$INJECTED_FILES"
        else
            printf '[]\n'
        fi
        printf '\n[nm rule list --json, module rules only]\n'
        printf '%s' "$RULE_LIST" | nm_read_records export-rules
        printf '\n[Partition topology]\n'
        awk '$5 == "/system" || $5 == "/product" || $5 == "/system_ext" {print $5}' /proc/self/mountinfo
        printf '\n[SELinux and asset labels]\n'
        getenforce
        ls -Zd /system/fonts/NotoColorEmoji.ttf /system/fonts/NotoColorEmojiFlags.ttf "$AUDIO_ACTIVE/ui/Lock.ogg" "$EMOJI_SOURCE"
        printf '\n[Audio properties]\n'
        for audio_prop in ro.config.ringtone ro.config.notification_sound ro.config.alarm_alert ro.config.lock_sound; do
            printf '%s=%s\n' "$audio_prop" "$(prop "$audio_prop")"
        done
        printf '\n[Meta Apps Status]\n%s\n' "$(meta_status_json)"
        printf '\n[end]\n'
    } > "$diag_temp"; then
        fail export_failed 'Could not write the diagnostic report.'
    fi
    if ! (set -C; cat "$diag_temp" > "$report"); then
        fail export_failed 'Could not save a new report in Download.'
    fi
    printf '{"ok":true,"path":%s}\n' "$(json_string "$report")" >&3
}

uptime_ms() {
    LC_ALL=C awk '{ printf "%.0f", $1 * 1000 }' /proc/uptime
}

patch_apps_json() {
    patch_start=$(uptime_ms) || patch_start=0
    patch_ok=true
    patch_apps manual || patch_ok=false
    patch_end=$(uptime_ms) || patch_end=$patch_start
    {
        printf '{"ok":%s,' "$patch_ok"
        if [ "$patch_ok" = false ]; then printf '"error":"patch_failed",'; fi
        patch_lock_json=false
        [ "$LOCK_META_EMOJI" = 0 ] || patch_lock_json=true
        patch_duration=$((patch_end - patch_start))
        printf '"mode":"%s","locked":%s,"patched_apps":%s,"skipped_apps":%s,"failed_apps":%s,"cleaned_junk_dirs":%s,"duration_ms":%s,"elapsed_ms":%s,"details":[' \
            "$META_PATCH_MODE" "$patch_lock_json" "$PATCHED_APPS" "$SKIPPED_APPS" "$FAILED_APPS" "$CLEANED_JUNK" "$patch_duration" "$patch_duration"
        separator=
        while read -r detail_package detail_user detail_state detail_size detail_lock detail_mcs detail_reason; do
            [ -n "$detail_package" ] || continue
            printf '%s{"package":%s,"user_id":%s,"label":%s,"state":%s,"size_bytes":%s,"locked":%s,"selinux_mcs_ok":%s,"reason":%s}' "$separator" \
                "$(json_string "$detail_package")" "$(json_string "$detail_user")" \
                "$(json_string "$(meta_app_label "$detail_package")")" "$(json_string "$detail_state")" \
                "$detail_size" "$detail_lock" "$detail_mcs" "$(json_string "$detail_reason")"
            separator=,
        done <<DETAILS
$PATCH_DETAILS
DETAILS
        printf ']}\n'
    } >&3
    [ "$patch_ok" = true ]
}

case "${1-}:$#" in
    status:1) status_snapshot status >&3 ;;
    set-config:3) set_config "$2" "$3" ;;
    reload-nomount:1) reload_nomount ;;
    patch-apps:1)
        require_mutation_lock
        patch_apps_json
        ;;
    clear-cache:1)
        require_mutation_lock
        clear_caches || fail cache_failed 'One or more cache operations failed. Other changes may have succeeded.'
        printf '{"ok":true,"cache_targets":%s}\n' "$CACHE_TARGETS" >&3
        ;;
    export-diag:1) export_diag ;;
    *) fail invalid_command 'Unknown action or invalid argument count.' ;;
esac
