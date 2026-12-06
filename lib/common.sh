#!/system/bin/sh

MODULE_ID=Sound_And_Emoji_IOS
STATE_DIR=/data/adb/sound_emoji_ios
CONFIG_FILE=$STATE_DIR/config.env
WATCHER_FILE=$STATE_DIR/watcher.pid
EMOJI_SOURCE=$MODDIR/system/fonts/NotoColorEmoji.ttf
EMOJI_BYTES=33616744
LOCK_BYTES=7921
META_STATUS_PACKAGES='com.facebook.orca com.facebook.katana com.facebook.lite com.instagram.android'
META_RAS_PACKAGES="$META_STATUS_PACKAGES com.facebook.mlite com.facebook.aura com.instagram.lite com.whatsapp com.whatsapp.w4b"
META_FONT_DIRS='app_ras_blobs files/ras_blobs'
MESSAGES=com.google.android.apps.messaging
GBOARD=com.google.android.inputmethod.latin
GMS=com.google.android.gms
GMS_COMPONENTS='com.google.android.gms.fonts.provider.FontsProvider com.google.android.gms.fonts.update.UpdateSchedulerService'

config_load() {
    AUTO_PATCH_APPS=0 WATCHER_DAEMON=0 LOCK_DYNAMIC_FONTS=0 DISABLE_GMS_FONTS=0 DEBUG_LOG=0
    META_PATCH_MODE=replace LOCK_META_EMOJI=1
    [ -f "$CONFIG_FILE" ] || return 0
    while IFS='=' read -r cfg_key cfg_value; do
        if [ "$cfg_key" = META_PATCH_MODE ]; then
            case "$cfg_value" in replace|dummy) META_PATCH_MODE=$cfg_value ;; esac
            continue
        fi
        case "$cfg_value" in 0|1) ;; *) continue ;; esac
        case "$cfg_key" in
            AUTO_PATCH_APPS) AUTO_PATCH_APPS=$cfg_value ;;
            WATCHER_DAEMON) WATCHER_DAEMON=$cfg_value ;;
            LOCK_META_EMOJI) LOCK_META_EMOJI=$cfg_value ;;
            LOCK_DYNAMIC_FONTS) LOCK_DYNAMIC_FONTS=$cfg_value ;;
            DISABLE_GMS_FONTS) DISABLE_GMS_FONTS=$cfg_value ;;
            DEBUG_LOG) DEBUG_LOG=$cfg_value ;;
        esac
    done < "$CONFIG_FILE" || :
}

state_init() (
    umask 077
    mkdir -p "$STATE_DIR" && chmod 0700 "$STATE_DIR"
)

config_save() (
    umask 077
    cfg_tmp=$(mktemp "$STATE_DIR/.config.XXXXXX") || exit 1
    trap 'rm -f "$cfg_tmp"' 0
    printf '%s\n' "AUTO_PATCH_APPS=$AUTO_PATCH_APPS" "WATCHER_DAEMON=$WATCHER_DAEMON" \
        "LOCK_DYNAMIC_FONTS=$LOCK_DYNAMIC_FONTS" "DISABLE_GMS_FONTS=$DISABLE_GMS_FONTS" \
        "DEBUG_LOG=$DEBUG_LOG" "META_PATCH_MODE=$META_PATCH_MODE" "LOCK_META_EMOJI=$LOCK_META_EMOJI" > "$cfg_tmp" && mv -f "$cfg_tmp" "$CONFIG_FILE"
)

# Locks are released by the kernel even if a command is killed.
lock_enter() {
    exec 9>>"$STATE_DIR/.action.flock" || return 1
    if nm_find; then
        "$NM" --try-lock <&9
    elif [ -x /data/adb/ksu/bin/busybox ]; then
        /data/adb/ksu/bin/busybox flock -n 9
    else
        flock -n 9
    fi
}

lock_wait() {
    lock_attempt=0
    until lock_enter; do
        lock_attempt=$((lock_attempt + 1))
        [ "$lock_attempt" -lt 20 ] || return 1
        sleep 0.15
    done
}

nm_injection_lock() {
    [ -d /data/adb/nomount ] || return 0
    exec 8>>/data/adb/nomount/.inject.flock &&
        "$NM" --try-lock <&8
}

stage_log() {
    [ "$DEBUG_LOG" = 1 ] || return 0
    (umask 077; printf '%s %s\n' "$(date '+%F %T')" "$2" >> "$STATE_DIR/$1.log")
}

prop() {
    getprop "$1" 2>/dev/null || :
}

file_size() {
    size_output=$(stat -Lc '%s' "$1" 2>/dev/null) || size_output=0
    case "$size_output" in ''|0[0-9]*|*[!0-9]*) size_output=0 ;; esac
    printf '%s' "$size_output"
}

product_is_separate() {
    [ -L /system/product ] || mountpoint -q /product 2>/dev/null ||
        awk '$5 == "/product" { found = 1 } END { exit !found }' /proc/self/mountinfo
}

audio_paths() {
    if [ -d "$MODDIR/product/media/audio" ]; then
        AUDIO_REL=product/media/audio
    elif [ -d "$MODDIR/system/product/media/audio" ]; then
        AUDIO_REL=system/product/media/audio
    else
        AUDIO_REL=system/media/audio
    fi
    AUDIO_ACTIVE=/$AUDIO_REL
}

module_enabled() {
    [ -f "$1/module.prop" ] && [ ! -e "$1/disable" ] && [ ! -e "$1/remove" ]
}

device_info() {
    DEVICE_MODEL=$(prop ro.product.model)
    ANDROID_VERSION=$(prop ro.build.version.release)
    ANDROID_API=$(prop ro.build.version.sdk)
    HYPEROS_VERSION=$(prop ro.mi.os.version.name)
    IS_HYPEROS=false MIFONT_DISABLED=false
    [ -n "$HYPEROS_VERSION" ] || return 0
    IS_HYPEROS=true
    hyperos_build=$(prop ro.build.version.incremental)
    case "$hyperos_build" in OS*) HYPEROS_VERSION=$hyperos_build ;; esac
    find_mifont_module || return 0
    if pidof zygiskd zygiskd64 zygiskd32 zygiskd-companion zygiskd64-companion >/dev/null 2>&1 ||
        [ "$(prop ro.dalvik.vm.native.bridge)" = libzygisk.so ]; then
        MIFONT_DISABLED=true
    fi
}

find_mifont_module() {
    for mifont_dir in /data/adb/modules/*; do
        module_enabled "$mifont_dir" || continue
        for mifont_lib in "$mifont_dir"/zygisk/*.so; do
            [ -f "$mifont_lib" ] || continue
            if grep -Eiq '^(id|name)=.*Disable[ _-]*Mi[ _-]*Font[ _-]*Overlay' "$mifont_dir/module.prop" 2>/dev/null; then
                return 0
            fi
            break
        done
    done
    return 1
}

nm_find() {
    NM=
    for nm_path in /data/adb/ksu/bin/nm /data/adb/modules/nomount/bin/nm; do
        [ -x "$nm_path" ] || continue
        NM=$nm_path
        return 0
    done
    return 1
}

# Read NoMount's flat module and rule records. JSON string tokens are consumed
# as units so punctuation inside realName or a path cannot create fields.
nm_read_records() {
    LC_ALL=C awk -v mode="$1" -v id="$MODULE_ID" -v root="${RULE_ROOT:-$MODDIR}/" '
        BEGIN { if (mode == "export-rules") printf "[" }
        function finish() {
            if (mode == "module" && field["modId"] == "\"" id "\"") {
                skip = (field["skipMount"] == "true")
                inject = (field["hasInjectable"] == "true")
                files = field["fileCount"]
                if (files !~ /^(0|[1-9][0-9]*)$/) files = 0
                print (skip ? "true" : "false"), (inject ? "true" : "false"), files
            }
            real = field["real"]
            gsub(/\\\//, "/", real)
            if (index(real, "\"" root) == 1) {
                count++
                if (mode == "export-rules" && real ~ /^"\/[A-Za-z0-9_.\/-]+"$/ &&
                    field["virtual"] ~ /^"\/[A-Za-z0-9_.\/-]+"$/) {
                    printf "%s{\"virtual\":%s,\"real\":%s}", sep, field["virtual"], real
                    sep = ","
                }
            }
        }
        {
            for (i = 1; i <= length($0); i += length(token)) {
                tail = substr($0, i)
                if (!match(tail, /^"([^"\\]|\\.)*"|^[A-Za-z0-9_.-]+/)) token = substr(tail, 1, 1)
                else token = substr(tail, 1, RLENGTH)
                if (token == "{") {
                    depth++
                    for (k in field) delete field[k]
                    key = ""
                    value = 0
                } else if (token == "}") {
                    if (depth > 0) finish()
                    for (k in field) delete field[k]
                    depth--
                    key = ""
                    value = 0
                } else if (token == ":") value = 1
                else if (token == "[" || token == "]" || token == ",") value = 0
                else if (depth > 0 && token !~ /^[[:space:]]$/) {
                    if (value) field[key] = token
                    else if (token ~ /^"/) key = substr(token, 2, length(token) - 2)
                    value = 0
                } else if (token ~ /^[[:space:]]$/) continue
            }
        }
        END {
            if (mode == "rules") print count + 0
            if (mode == "export-rules") print "]"
        }'
}

nm_uid_count() {
    LC_ALL=C awk '
        { input = input $0 "\n" }
        END {
            for (i = 1; i <= length(input); i += length(t)) {
                rest = substr(input, i)
                if (match(rest, /^"([^"\\]|\\.)*"/)) t = substr(rest, 1, RLENGTH)
                else t = substr(rest, 1, 1)
                if (depth == 1 && t == ",") { n++; continue }
                if (depth == 1 && t !~ /^[[:space:]]$/ && t != "]") item = 1
                if (t == "[" || t == "{") depth++
                if (t == "]" || t == "}") depth--
            }
            print (item ? n + 1 : 0)
        }'
}

nm_snapshot() {
    ENGINE_TYPE=none DRIVER_VERSION= SKIP_MOUNT=false HAS_INJECTABLE=false
    INJECTED_FILES=0 RULE_COUNT=0 UID_EXCEPTIONS=0
    MODULE_LIST= RULE_LIST= UID_LIST= MODULE_RECORD_FOUND=false
    [ ! -e "$MODDIR/skip_mount" ] || SKIP_MOUNT=true
    nm_find || return 0
    DRIVER_VERSION=$("$NM" version 2>/dev/null) || { DRIVER_VERSION=; return 0; }
    ENGINE_TYPE=nomount
    MODULE_LIST=$("$NM" module list --json "--only=$MODULE_ID" 2>/dev/null) || MODULE_LIST=
    RULE_LIST=$("$NM" rule list --json 2>/dev/null) || RULE_LIST=
    nm_fields=$(nm_read_records module <<MODULE_RECORDS
$MODULE_LIST
MODULE_RECORDS
    ) || nm_fields=
    if [ -z "$nm_fields" ] && [ "${1-}" != diagnostic ]; then
        nm_fields=$("$NM" module list --json 2>/dev/null | nm_read_records module) || nm_fields=
    fi
    if [ -n "$nm_fields" ]; then
        MODULE_RECORD_FOUND=true
        IFS=' ' read -r driver_skip HAS_INJECTABLE INJECTED_FILES <<FIELDS
$nm_fields
FIELDS
        [ "$driver_skip" != true ] || SKIP_MOUNT=true
    fi
    # A checkout can inspect the live installation without exporting other modules' rules.
    RULE_ROOT=/data/adb/modules/$MODULE_ID
    if [ ! -f "$RULE_ROOT/module.prop" ]; then
        RULE_ROOT=$(realpath "$MODDIR" 2>/dev/null) || RULE_ROOT=$MODDIR
    fi
    if [ -n "$RULE_LIST" ]; then
        RULE_COUNT=$(nm_read_records rules <<RULE_RECORDS
$RULE_LIST
RULE_RECORDS
        ) || RULE_COUNT=0
    fi
    case "$RULE_COUNT" in ''|0[0-9]*|*[!0-9]*) RULE_COUNT=0 ;; esac
    case "$INJECTED_FILES" in ''|0[0-9]*|*[!0-9]*) INJECTED_FILES=0 ;; esac
    [ "$MODULE_RECORD_FOUND" = true ] || INJECTED_FILES=$RULE_COUNT
    if [ "${1-}" != diagnostic ]; then
        UID_LIST=$("$NM" uid list 2>/dev/null) || UID_LIST=
        case "$UID_LIST" in
            ''|'[]') ;;
            *) UID_EXCEPTIONS=$(nm_uid_count <<UID_RECORDS
$UID_LIST
UID_RECORDS
            ) || UID_EXCEPTIONS=0 ;;
        esac
        case "$UID_EXCEPTIONS" in ''|0[0-9]*|*[!0-9]*) UID_EXCEPTIONS=0 ;; esac
    else
        UID_EXCEPTIONS=null
    fi
}

verify_status() {
    if [ "$1" -eq 0 ]; then
        ASSET_STATUS=missing
    elif [ "$1" -eq "$2" ] && [ "$2" -eq "$3" ]; then
        ASSET_STATUS=pass
    else
        ASSET_STATUS=stock
    fi
}

verify_assets() {
    audio_paths
    if [ "$AUDIO_REL" = system/product/media/audio ] && [ -f /product/media/audio/ui/Lock.ogg ]; then
        AUDIO_ACTIVE=/product/media/audio
    fi
    emoji_active=/system/fonts/NotoColorEmoji.ttf
    audio_active=$AUDIO_ACTIVE/ui/Lock.ogg
    audio_source=$MODDIR/$AUDIO_REL/ui/Lock.ogg
    EMOJI_ACTIVE_BYTES=0 EMOJI_MODULE_BYTES=0 AUDIO_ACTIVE_BYTES=0 AUDIO_MODULE_BYTES=0
    SF_COUNT=0 SF_ACTIVE_COUNT=0 SF_MODULE_COUNT=0

    # Stat in one batch. Toybox still prints successful entries if a file is missing.
    set -- "$emoji_active" "$EMOJI_SOURCE" "$audio_active" "$audio_source"
    for sf_font in "$MODDIR"/system/fonts/SF-Pro-Display-*.ttf; do
        [ -f "$sf_font" ] || continue
        SF_MODULE_COUNT=$((SF_MODULE_COUNT + 1))
        set -- "$@" "/system/fonts/${sf_font##*/}" "$sf_font"
    done
    asset_sizes=$(stat -Lc '%s %n' "$@" 2>/dev/null) || :
    sf_active=0 sf_live_name=
    while IFS=' ' read -r bytes asset; do
        case "$bytes" in ''|0[0-9]*|*[!0-9]*) continue ;; esac
        case "$asset" in
            "$emoji_active") EMOJI_ACTIVE_BYTES=$bytes ;;
            "$EMOJI_SOURCE") EMOJI_MODULE_BYTES=$bytes ;;
            "$audio_active") AUDIO_ACTIVE_BYTES=$bytes ;;
            "$audio_source") AUDIO_MODULE_BYTES=$bytes ;;
            /system/fonts/SF-Pro-Display-*.ttf)
                sf_active=$bytes sf_live_name=${asset##*/}
                [ "$bytes" -eq 0 ] || SF_ACTIVE_COUNT=$((SF_ACTIVE_COUNT + 1))
                ;;
            "$MODDIR"/system/fonts/SF-Pro-Display-*.ttf)
                if [ "$sf_live_name" = "${asset##*/}" ] && [ "$sf_active" -gt 0 ] && [ "$sf_active" -eq "$bytes" ]; then
                    SF_COUNT=$((SF_COUNT + 1))
                fi
                sf_active=0 sf_live_name=
                ;;
        esac
    done <<ASSET_SIZES
$asset_sizes
ASSET_SIZES
    verify_status "$EMOJI_ACTIVE_BYTES" "$EMOJI_MODULE_BYTES" "$EMOJI_BYTES"
    EMOJI_STATUS=$ASSET_STATUS
    verify_status "$AUDIO_ACTIVE_BYTES" "$AUDIO_MODULE_BYTES" "$LOCK_BYTES"
    AUDIO_STATUS=$ASSET_STATUS
    AUDIO_FILE_COUNT=0
    for audio_file in "$MODDIR/$AUDIO_REL"/*/*.ogg; do
        [ -f "$audio_file" ] || continue
        AUDIO_FILE_COUNT=$((AUDIO_FILE_COUNT + 1))
    done
    verify_status "$SF_ACTIVE_COUNT" "$SF_COUNT" 16
    SF_STATUS=$ASSET_STATUS
    SF_SYSTEM_MAPPED=false
    if grep -Eiq '(^|[>"/[:space:]])SF-Pro[^<"]*\.ttf([<"[:space:]]|$)' /system/etc/font_fallback.xml /system/etc/fonts.xml 2>/dev/null; then
        SF_SYSTEM_MAPPED=true
    fi
}

user_id_valid() {
    case "$1" in ''|*[!0-9]*) return 1 ;; esac
}

safe_dir() {
    [ -d "$1" ] && [ ! -L "$1" ]
}

dynamic_fonts_locked() {
    [ -d /data/fonts/files ] || return 1
    attrs=$(lsattr -d /data/fonts/files 2>/dev/null) || return 1
    case "${attrs%% *}" in *i*) return 0 ;; *) return 1 ;; esac
}

dynamic_fonts_apply() {
    case "$1" in
        1) safe_dir /data/fonts/files && chattr +i /data/fonts/files && dynamic_fonts_locked ;;
        0)
            if safe_dir /data/fonts/files; then
                chattr -i /data/fonts/files
            fi
            ;;
    esac
}

gms_restore() {
    gms_result=0
    for gms_mark in "$STATE_DIR"/gms.*.*; do
        [ -f "$gms_mark" ] || continue
        gms_tag=${gms_mark##*/gms.}
        gms_id=${gms_tag%%.*}
        gms_cls=${gms_tag#*.}
        user_id_valid "$gms_id" || continue
        case " $GMS_COMPONENTS " in *" $gms_cls "*) ;; *) continue ;; esac
        if [ -d "/data/user/$gms_id" ] &&
            ! pm enable --user "$gms_id" "$GMS/$gms_cls" >/dev/null; then
            gms_result=1
            continue
        fi
        rm -f "$gms_mark" || gms_result=1
    done
    return "$gms_result"
}

gms_disable() {
    gms_snapshot=$(dumpsys package "$GMS") || return 1
    gms_disabled=$(printf '%s\n' "$gms_snapshot" | awk '
        $1 == "User" && $2 ~ /^[0-9]+:$/ {
            user = $2
            sub(/:$/, "", user)
            section = 0
            next
        }
        $1 == "disabledComponents:" { section = 1; next }
        $1 ~ /:$/ { section = 0 }
        user != "" && section && NF == 1 { print user "." $1 }
    ')
    for gms_user in /data/user/*; do
        gms_id=${gms_user##*/}
        user_id_valid "$gms_id" && [ -d "$gms_user/$GMS" ] || continue
        for gms_cls in $GMS_COMPONENTS; do
            gms_tag=$gms_id.$gms_cls
            gms_mark=$STATE_DIR/gms.$gms_tag
            [ ! -f "$gms_mark" ] || continue
            if printf '%s\n' "$gms_disabled" | grep -Fxq "$gms_tag"; then
                continue
            fi
            (umask 077; : > "$gms_mark") || return 1
            if ! pm disable --user "$gms_id" "$GMS/$gms_cls" >/dev/null; then
                rm -f "$gms_mark"
                return 1
            fi
        done
    done
    return 0
}

migrate_legacy() {
    [ -f "$STATE_DIR/migrate-v2" ] || return 0
    dynamic_fonts_apply 0
    for legacy_user in /data/user/*; do
        legacy_id=${legacy_user##*/}
        user_id_valid "$legacy_id" && [ -d "$legacy_user/$GMS" ] || continue
        for legacy_cls in $GMS_COMPONENTS; do
            pm enable --user "$legacy_id" "$GMS/$legacy_cls" >/dev/null 2>&1
        done
    done
    rm -f "$STATE_DIR/migrate-v2"
}

# Cache mutations stay below explicitly named directories and never follow
# a symlink supplied by an app. A result of 2 indicates no matching file.
purge_files() (
    purge_base=$1
    purge_sub=$2
    shift 2
    safe_dir "$purge_base" || exit 2
    while [ -n "$purge_sub" ]; do
        purge_base=$purge_base/${purge_sub%%/*}
        safe_dir "$purge_base" || exit 2
        case "$purge_sub" in */*) purge_sub=${purge_sub#*/} ;; *) purge_sub= ;; esac
    done
    purge_real=$(realpath "$purge_base") || exit 1
    case "$purge_base" in
        /data/user/*/*)
            purge_rel=${purge_base#/data/user/}
            purge_user=${purge_rel%%/*}
            trusted_user=$(realpath "/data/user/$purge_user") || exit 1
            [ "$purge_real" = "$trusted_user/${purge_rel#*/}" ] || exit 1
            ;;
        *) [ "$purge_real" = "$purge_base" ] || exit 1 ;;
    esac
    CDPATH= cd -P "$purge_base" && [ "$PWD" = "$purge_real" ] || exit 1
    result=2
    for pattern do
        for entry in ./$pattern; do
            [ -f "$entry" ] && [ ! -L "$entry" ] || continue
            rm -f "$entry" || exit 1
            result=0
        done
    done
    exit "$result"
)

record_purge() {
    purge_status=0
    purge_output=$(purge_files "$@" 2>&1) || purge_status=$?
    case "$purge_status" in
        0) ACTION_CHANGED=true ;;
        1) ACTION_FAILED=true
            PURGE_ERROR="clear_cache $2: $(printf '%s' "${purge_output:-cannot enter cache directory}" | LC_ALL=C tr -cd ' -~' | cut -c 1-220)" ;;
    esac
}

gboard_caches() {
    record_purge "$1" files/fonts '*.ttf' '*.otf' '*.ttc'
    record_purge "$1" databases bundled_emoji_provider.db bundled_emoji_provider.db-wal \
        bundled_emoji_provider.db-shm bundled_emoji_provider.db-journal
    record_purge "$1" cache '*emoji*.ttf' '*Emoji*.ttf' '*emoji*.otf' '*Emoji*.otf'
}

meta_label() {
    meta_listing=$(ls -dZ "$1" 2>/dev/null) || return 1
    while IFS=' ' read -r meta_token meta_listing; do
        case "$meta_token" in
            u:object_r:*) printf '%s' "$meta_token"; return 0 ;;
            '') return 1 ;;
        esac
    done <<LABEL
$meta_listing
LABEL
    return 1
}

meta_enter() {
    safe_dir "$1" || return 2
    case "$2" in files/*) safe_dir "$1/files" || return 2 ;; esac
    safe_dir "$1/$2" || return 2
    meta_user_dir=$(realpath "${1%/*}") || return 1
    CDPATH= cd -P "$1/$2" && [ "$PWD" = "$meta_user_dir/${1##*/}/$2" ]
}

meta_context_for() {
    meta_label . && return 0
    case "$1" in
        files/ras_blobs) meta_label ../.. || true ;;
        *) meta_label .. || true ;;
    esac
}

meta_inspect() {
    META_SIZE=$(file_size "$1")
    META_MODE=stock META_LOCKED=false META_MCS=false
    case "$META_SIZE" in
        0) META_MODE=dummy ;;
        "$EMOJI_BYTES") META_MODE=replace ;;
    esac
    if meta_has_lock "$1"; then META_LOCKED=true; fi
    inspect_ctx=$(meta_label "$1") || inspect_ctx=
    if [ -n "$2" ] && [ "$inspect_ctx" = "$2" ]; then META_MCS=true; fi
}

meta_has_lock() {
    meta_attrs=$(lsattr -d "$1" 2>/dev/null) || return 2
    case "${meta_attrs%% *}" in *i*) return 0 ;; *) return 1 ;; esac
}

meta_app_label() {
    case "$1" in
        com.facebook.orca) printf Messenger ;;
        com.facebook.katana) printf Facebook ;;
        com.facebook.lite|com.facebook.mlite) printf 'Facebook Lite' ;;
        com.facebook.aura) printf 'Meta App Manager' ;;
        com.instagram.android) printf Instagram ;;
        com.instagram.lite) printf 'Instagram Lite' ;;
        com.whatsapp) printf WhatsApp ;;
        com.whatsapp.w4b) printf 'WhatsApp Business' ;;
        "$GBOARD") printf Gboard ;;
        "$MESSAGES") printf Messages ;;
    esac
}

meta_step() {
    step_name=$1
    shift
    if step_output=$("$@" 2>&1); then return 0; fi
    META_ERROR="$step_name: $(printf '%s' "${step_output:-exit status nonzero}" |
        LC_ALL=C tr -cd ' -~' | cut -c 1-220)"
    return 1
}

meta_unlock() {
    chattr -i "$1" 2>/dev/null || true
    unlock_status=0
    meta_has_lock "$1" || unlock_status=$?
    [ "$unlock_status" = 1 ] || meta_step unlock chattr -i "$1"
}

meta_dir_junk() (
    junk_count=0 META_ERROR=
    junk_code=0
    meta_enter "$1" "$2" || junk_code=$?
    case "$junk_code" in
        0)
            for junk in ./.sound-emoji.*; do
                [ -e "$junk" ] || [ -L "$junk" ] || continue
                if [ "$3" = count ] || meta_step cleanup_junk rm -rf "$junk"; then
                    junk_count=$((junk_count + 1))
                fi
            done
            ;;
        1) META_ERROR="cleanup_junk: cannot enter $2" ;;
    esac
    printf '%s %s\n' "$junk_count" "$META_ERROR"
    [ -z "$META_ERROR" ]
)

meta_junk() (
    total_junk=0 junk_error=
    for junk_sub in $META_FONT_DIRS; do
        junk_summary=$(meta_dir_junk "$1" "$junk_sub" "$2") || junk_error=${junk_summary#* }
        total_junk=$((total_junk + ${junk_summary%% *}))
    done
    printf '%s %s\n' "$total_junk" "$junk_error"
    [ -z "$junk_error" ]
)

meta_sweep_junk() {
    META_JUNK_COUNT=0
    sweep_result=0
    for sweep_user in /data/user/*; do
        user_id_valid "${sweep_user##*/}" || continue
        for sweep_pkg in $META_RAS_PACKAGES; do
            sweep_junk=$(meta_junk "$sweep_user/$sweep_pkg" "$1") || sweep_result=1
            META_JUNK_COUNT=$((META_JUNK_COUNT + ${sweep_junk%% *}))
        done
    done
    return "$sweep_result"
}

meta_prepare_data() {
    if [ "$META_PATCH_MODE" = replace ]; then
        cat "$EMOJI_SOURCE"
    else
        :
    fi > "$1"
}

meta_install_font() {
    [ "$META_PATCH_MODE" = dummy ] ||
        [ "$(file_size "$EMOJI_SOURCE")" = "$EMOJI_BYTES" ] ||
        { META_ERROR='source_size: module font does not match expected size'; return 1; }
    if ! meta_step create_temp mktemp ./.sound-emoji.XXXXXX; then return 1; fi
    meta_tmp=$step_output
    # Pass the open file as stdin to each Toybox command. A renamed temp path
    # cannot redirect the write or metadata operations to another inode.
    if ! [ -f "$meta_tmp" ] || [ -L "$meta_tmp" ] || ! exec 7<"$meta_tmp"; then
        META_ERROR='open_temp: temporary file disappeared or changed type'
        return 1
    fi
    meta_fd=/proc/self/fd/0
    meta_step stat_temp stat -Lc '%d:%i %u:%a:%h' "$meta_fd" <&7 || return 1
    case "$step_output" in
        *' 0:600:1') meta_inode=${step_output%% *} ;;
        *) META_ERROR='verify_temp: expected a private root-owned temporary file'; return 1 ;;
    esac
    meta_step write_font meta_prepare_data "$meta_fd" <&7 &&
        meta_step chown chown "$meta_owner" "$meta_fd" <&7 &&
        meta_step chmod chmod 444 "$meta_fd" <&7 || return 1
    if [ -n "$meta_context" ]; then
        meta_step chcon chcon "$meta_context" "$meta_fd" <&7 || return 1
    else
        meta_step restorecon restorecon "$meta_tmp" || return 1
    fi
    [ -f "$meta_font" ] && [ ! -L "$meta_font" ] ||
        { META_ERROR='verify_target: font disappeared or changed type'; return 1; }
    if [ "$META_MODE" = stock ] && [ ! -e "$meta_backup" ] && [ ! -L "$meta_backup" ]; then
        meta_step backup ln "$meta_font" "$meta_backup" || return 1
    fi
    meta_step stat_temp_path stat -c '%d:%i' "$meta_tmp" || return 1
    [ "$step_output" = "$meta_inode" ] ||
        { META_ERROR='verify_temp: temporary file changed before rename'; return 1; }
    meta_step rename mv -fT "$meta_tmp" "$meta_font" || return 1
    meta_tmp=
}

meta_patch_font() (
    meta_entry=0
    meta_enter "$1" "$2" || meta_entry=$?
    [ "$meta_entry" -ne 2 ] || exit 2
    META_ERROR= META_SIZE=0 META_LOCKED=false META_MCS=false
    if [ "$meta_entry" -ne 0 ]; then
        printf '0 false false enter_directory: %s\n' "$2"
        exit 1
    fi
    meta_font=./FacebookEmoji.ttf
    meta_backup=$meta_font.sound-emoji-ios-original
    [ -f "$meta_font" ] && [ ! -L "$meta_font" ] || exit 2
    meta_tmp=
    trap '[ -z "$meta_tmp" ] || rm -f "$meta_tmp"' 0
    trap 'exit 1' HUP INT TERM
    meta_context=$(meta_context_for "$2")
    desired_lock=false
    [ "$LOCK_META_EMOJI" = 0 ] || desired_lock=true
    meta_inspect "$meta_font" "$meta_context"
    if meta_step owner stat -c '%u:%g' . && meta_owner=$step_output &&
        meta_step metadata stat -c '%u:%g %a' "$meta_font"; then
        if [ "$META_MODE" != "$META_PATCH_MODE" ] ||
            [ "$META_MCS" != true ] || [ "$step_output" != "$meta_owner 444" ]; then
            am force-stop --user "$3" "$4" >/dev/null 2>&1 || true
            if meta_unlock "$meta_font" && meta_install_font && [ "$desired_lock" = true ]; then
                meta_step lock chattr +i "$meta_font" || true
            fi
        elif [ "$META_LOCKED" != "$desired_lock" ]; then
            if [ "$desired_lock" = true ]; then
                meta_step lock chattr +i "$meta_font" || true
            else
                meta_unlock "$meta_font" || true
            fi
        fi
    fi
    meta_inspect "$meta_font" "$meta_context"
    if [ -z "$META_ERROR" ]; then
        if [ ! -f "$meta_font" ] || [ -L "$meta_font" ] || [ "$META_MODE" != "$META_PATCH_MODE" ]; then
            META_ERROR='verify_size: font missing or has unexpected size'
        elif ! meta_step verify_lock lsattr -d "$meta_font"; then
            :
        elif [ "$META_LOCKED" != "$desired_lock" ]; then
            META_ERROR='verify_lock: immutable flag differs from configuration'
        elif [ -n "$meta_context" ] && [ "$META_MCS" != true ]; then
            META_ERROR='verify_context: font label differs from app data label'
        fi
    fi
    if [ -n "$meta_tmp" ]; then
        previous_error=$META_ERROR
        if meta_step remove_temp rm -f "$meta_tmp"; then
            meta_tmp=
        else
            META_ERROR="${previous_error:+$previous_error; }$META_ERROR"
        fi
    fi
    printf '%s %s %s %s\n' "$META_SIZE" "$META_LOCKED" "$META_MCS" "${META_ERROR:-ok}"
    [ -z "$META_ERROR" ]
)

meta_revert_font() (
    meta_entry=0
    meta_enter "$1" "$2" || meta_entry=$?
    [ "$meta_entry" -eq 0 ] || { [ "$meta_entry" -eq 2 ]; exit "$?"; }
    meta_font=./FacebookEmoji.ttf
    meta_backup=$meta_font.sound-emoji-ios-original
    if [ -f "$meta_font" ] && [ ! -L "$meta_font" ]; then
        meta_unlock "$meta_font" || { printf '%s\n' "$META_ERROR" >&2; exit 1; }
    fi
    [ "$3" = restore ] || exit 0
    [ ! -L "$meta_font" ] || exit 0
    meta_inspect "$meta_font" ''
    if [ -f "$meta_backup" ] && [ ! -L "$meta_backup" ]; then
        case "$META_MODE" in
            replace|dummy) mv -fT "$meta_backup" "$meta_font" ;;
            *) rm -f "$meta_backup" ;;
        esac
    elif [ "$META_MODE" = replace ]; then
        if cmp -s "$EMOJI_SOURCE" "$meta_font"; then rm -f "$meta_font"; fi
    elif [ "$META_MODE" = dummy ] && [ -f "$meta_font" ] &&
        [ "$(stat -c '%a' "$meta_font")" = 444 ]; then
        rm -f "$meta_font"
    fi
)

restore_meta_fonts() {
    restore_result=0
    if [ "$1" = restore ]; then meta_sweep_junk clean || restore_result=1; fi
    for restore_user in /data/user/*; do
        user_id_valid "${restore_user##*/}" || continue
        for restore_pkg in $META_RAS_PACKAGES; do
            for restore_sub in $META_FONT_DIRS; do
                meta_revert_font "$restore_user/$restore_pkg" "$restore_sub" "$1" || restore_result=1
            done
        done
    done
    return "$restore_result"
}

meta_clean_cache() (
    safe_dir "$1" && safe_dir "$1/cache" || exit 0
    meta_user_dir=$(realpath "${1%/*}") || exit 1
    CDPATH= cd -P "$1/cache" && [ "$PWD" = "$meta_user_dir/${1##*/}/cache" ] || exit 1
    for cache_item in ./fb_temp ./*emoji*; do
        [ -e "$cache_item" ] || [ -L "$cache_item" ] || continue
        rm -rf "$cache_item" || exit 1
    done
)

patch_meta_app() {
    patch_reason=no_emoji_target
    junk_output=$(meta_junk "$patch_dir" clean) || {
        patch_reason=${junk_output#* }
        patch_state=failed
    }
    CLEANED_JUNK=$((CLEANED_JUNK + ${junk_output%% *}))
    for patch_sub in $META_FONT_DIRS; do
        font_code=0
        font_result=$(meta_patch_font "$patch_dir" "$patch_sub" "$patch_uid" "$patch_pkg") || font_code=$?
        [ "$font_code" -ne 2 ] || continue
        read -r font_size font_locked font_mcs font_reason <<RESULT
$font_result
RESULT
        if [ "$patch_state" = skipped ] || [ "$font_code" -ne 0 ]; then
            patch_size=$font_size patch_locked=$font_locked patch_mcs=$font_mcs
        else
            [ "$font_locked" = true ] || patch_locked=false
            [ "$font_mcs" = true ] || patch_mcs=false
        fi
        if [ "$font_code" -ne 0 ]; then
            patch_reason="$patch_sub: ${font_reason:-font worker exited $font_code}"
            patch_state=failed
        elif [ "$patch_state" != failed ]; then
            patch_reason=ok patch_state=patched
        fi
    done
    if [ "$patch_state" = patched ] && [ "$1" != watcher ]; then
        if ! meta_step clear_font_cache meta_clean_cache "$patch_dir"; then
            patch_reason=$META_ERROR patch_state=failed
        fi
        am force-stop --user "$patch_uid" "$patch_pkg" >/dev/null 2>&1 || true
    fi
}

patch_apps() {
    config_load
    PATCHED_APPS=0 SKIPPED_APPS=0 FAILED_APPS=0 CLEANED_JUNK=0 PATCH_DETAILS=
    patch_packages=$META_RAS_PACKAGES
    if [ "$1" != watcher ]; then patch_packages="$patch_packages $GBOARD $MESSAGES"; fi
    for patch_user in /data/user/*; do
        patch_uid=${patch_user##*/}
        user_id_valid "$patch_uid" || continue
        for patch_pkg in $patch_packages; do
            patch_dir=$patch_user/$patch_pkg
            patch_state=skipped patch_reason=no_emoji_target
            patch_size=0 patch_locked=false patch_mcs=false
            if ! safe_dir "$patch_dir"; then
                continue
            fi
            case "$patch_pkg" in
                "$GBOARD"|"$MESSAGES")
                    ACTION_CHANGED=false ACTION_FAILED=false
                    if [ "$patch_pkg" = "$GBOARD" ]; then
                        gboard_caches "$patch_dir"
                    else
                        record_purge "$patch_dir" files/fonts '*.ttf' '*.otf' '*.ttc'
                        record_purge "$patch_dir" cache '*emoji*.ttf' '*Emoji*.ttf' '*emoji*.otf' '*Emoji*.otf'
                    fi
                    patch_reason=no_font_cache
                    if [ "$ACTION_FAILED" = true ]; then
                        patch_reason=$PURGE_ERROR patch_state=failed
                    elif [ "$ACTION_CHANGED" = true ]; then
                        patch_reason=ok patch_state=patched
                        am force-stop --user "$patch_uid" "$patch_pkg" >/dev/null 2>&1 || true
                    fi
                    ;;
                *) patch_meta_app "$1" ;;
            esac
            case "$patch_state" in
                patched) PATCHED_APPS=$((PATCHED_APPS + 1)) ;;
                skipped) SKIPPED_APPS=$((SKIPPED_APPS + 1)) ;;
                failed) FAILED_APPS=$((FAILED_APPS + 1)) ;;
            esac
            PATCH_DETAILS="$PATCH_DETAILS$patch_pkg $patch_uid $patch_state ${patch_size:-0} ${patch_locked:-false} ${patch_mcs:-false} $patch_reason
"
        done
    done
    [ "$FAILED_APPS" -eq 0 ]
}

clear_caches() {
    CACHE_TARGETS=0
    ACTION_FAILED=false
    meta_sweep_junk clean || ACTION_FAILED=true
    for cache_user in /data/user/*; do
        cache_uid=${cache_user##*/}
        user_id_valid "$cache_uid" || continue
        ACTION_CHANGED=false
        gboard_caches "$cache_user/$GBOARD"
        [ "$ACTION_CHANGED" = true ] || continue
        CACHE_TARGETS=$((CACHE_TARGETS + 1))
        am force-stop --user "$cache_uid" "$GBOARD" >/dev/null 2>&1 || :
    done
    if [ -n "$(prop ro.mi.os.version.name)" ]; then
        for theme_dir in /data/system/theme /data/system/theme_magic; do
            ACTION_CHANGED=false
            record_purge "$theme_dir" fonts '*emoji*.ttf' '*Emoji*.ttf' '*emoji*.otf' '*Emoji*.otf'
            record_purge "$theme_dir" default '*emoji*.ttf' '*Emoji*.ttf' '*emoji*.otf' '*Emoji*.otf'
            [ "$ACTION_CHANGED" = false ] || CACHE_TARGETS=$((CACHE_TARGETS + 1))
        done
    fi
    [ "$ACTION_FAILED" = false ]
}

watcher_pid() {
    [ -f "$WATCHER_FILE" ] || return 1
    IFS= read -r watch_pid < "$WATCHER_FILE" || return 1
    case "$watch_pid" in ''|0*|1|*[!0-9]*) return 1 ;; esac
    [ -r "/proc/$watch_pid/cmdline" ] || return 1
    tr '\000' '\n' < "/proc/$watch_pid/cmdline" |
        awk -v script="$MODDIR/service.sh" 'NR == 2 { s = $0 } NR == 3 { ok = s == script && $0 == "--watch" } END { exit !ok }' ||
        return 1
    printf '%s' "$watch_pid"
}

watcher_apply() {
    running=$(watcher_pid) || running=
    if [ "$1" = 0 ]; then
        if [ -n "$running" ]; then
            kill "$running" 2>/dev/null || return 1
        fi
        rm -f "$WATCHER_FILE"
    elif [ -z "$running" ]; then
        [ -x /system/bin/sh ] && [ -r "$MODDIR/service.sh" ] || return 1
        /system/bin/sh "$MODDIR/service.sh" --watch </dev/null >/dev/null 2>&1 3>&- 8>&- 9>&- &
        new_pid=$!
        if ! (umask 077; printf '%s\n' "$new_pid" > "$WATCHER_FILE"); then
            kill "$new_pid" 2>/dev/null || :
            wait "$new_pid" 2>/dev/null || :
            return 1
        fi
        watch_attempt=0
        until watcher_pid >/dev/null; do
            watch_attempt=$((watch_attempt + 1))
            if [ "$watch_attempt" -ge 10 ]; then
                kill "$new_pid" 2>/dev/null || :
                wait "$new_pid" 2>/dev/null || :
                rm -f "$WATCHER_FILE"
                return 1
            fi
            sleep 0.05
        done
    fi
}

watcher_loop() {
    watch_sleep=
    trap 'if [ -n "$watch_sleep" ]; then
        kill "$watch_sleep" 2>/dev/null || :
        wait "$watch_sleep" 2>/dev/null || :
    fi
    exit 0' HUP INT TERM
    while :; do
        sleep 300 &
        watch_sleep=$!
        wait "$watch_sleep" || :
        watch_sleep=
        config_load
        [ "$WATCHER_DAEMON" = 1 ] && module_enabled "$MODDIR" || return 0
        (
            lock_enter || exit 0
            config_load
            [ "$WATCHER_DAEMON" = 1 ] || exit 0
            patch_apps watcher
        )
    done
}
