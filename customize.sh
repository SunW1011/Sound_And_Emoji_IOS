#!/system/bin/sh

install_backend() (
    MODDIR=$MODPATH
    . "$MODDIR/lib/common.sh" || exit 1

    [ "$(file_size "$EMOJI_SOURCE")" = "$EMOJI_BYTES" ] || exit 1
    set -- "$MODDIR"/system/fonts/SF-Pro-Display-*.ttf
    [ "$#" -eq 16 ] || exit 1
    for packaged_font do
        [ -s "$packaged_font" ] && [ ! -L "$packaged_font" ] || exit 1
    done

    audio_paths
    source_audio=$MODDIR/$AUDIO_REL
    set -- "$source_audio"/*/*.ogg
    [ "$#" -eq 37 ] || exit 1
    for packaged_audio do
        [ -s "$packaged_audio" ] && [ ! -L "$packaged_audio" ] || exit 1
    done
    [ "$(file_size "$source_audio/ui/Lock.ogg")" = "$LOCK_BYTES" ] || exit 1

    if product_is_separate; then
        target_rel=product/media/audio
    elif [ -d /system/product/media/audio ]; then
        target_rel=system/product/media/audio
    else
        target_rel=system/media/audio
    fi
    if [ "$target_rel" != "$AUDIO_REL" ]; then
        target_audio=$MODDIR/$target_rel
        [ ! -e "$target_audio" ] && [ ! -L "$target_audio" ] || exit 1
        mkdir -p "${target_audio%/*}" && mv "$source_audio" "$target_audio" || exit 1
        rmdir "${source_audio%/*}" 2>/dev/null || :
        rmdir "${source_audio%/media/audio}" 2>/dev/null || :
    fi
    audio_paths

    old_dir=/data/adb/modules/$MODULE_ID
    old_version=$(sed -n 's/^versionCode=//p' "$old_dir/module.prop" 2>/dev/null)
    for rom_font in /system/fonts/*[Ee]moji*.ttf; do
        [ -f "$rom_font" ] || continue
        alias_name=${rom_font##*/}
        case "$alias_name" in NotoColorEmoji.ttf) continue ;; esac
        alias_target=$MODDIR/system/fonts/$alias_name
        [ ! -e "$alias_target" ] && [ ! -L "$alias_target" ] || continue
        # A V2 overlay may expose aliases it invented. An overlaid alias with
        # unprovable stock backing must be skipped during that upgrade.
        case "$old_version" in
            2[0-9][0-9])
                if [ -f "$old_dir/system/fonts/$alias_name" ] &&
                    [ "$(file_size "$rom_font")" = "$EMOJI_BYTES" ]; then
                    continue
                fi
                ;;
        esac
        ln "$EMOJI_SOURCE" "$alias_target" 2>/dev/null ||
            cp "$EMOJI_SOURCE" "$alias_target" || exit 1
    done

    if [ "$AUDIO_ACTIVE" != /product/media/audio ]; then
        sed "s|=/product/media/audio/|=$AUDIO_ACTIVE/|" "$MODDIR/system.prop" > "$MODDIR/.system.prop" &&
            mv -f "$MODDIR/.system.prop" "$MODDIR/system.prop" || exit 1
    fi

    # Remove a marker inherited by the installer. Never alter the active module.
    rm -f "$MODDIR/skip_mount" || exit 1
    set_perm_recursive "$MODDIR" 0 0 0755 0644 u:object_r:system_file:s0 || exit 1
    for entry in "$MODDIR"/*.sh "$MODDIR"/bin/*.sh; do
        chmod 0755 "$entry" || exit 1
    done

    state_init || exit 1
    config_load
    [ -f "$CONFIG_FILE" ] || config_save || exit 1
    case "$old_version" in
        2[0-9][0-9]) (umask 077; : > "$STATE_DIR/migrate-v2") || exit 1 ;;
    esac
    stage_log install "Audio=$AUDIO_ACTIVE; 37 OGG; 16 SF Pro; emoji=$EMOJI_BYTES"
    ui_print "- 37 OGG: $AUDIO_ACTIVE"
    ui_print "- 16 SF Pro + NotoColorEmoji.ttf: /system/fonts"

    hyperos_info
    if [ "$IS_HYPEROS" = true ] && [ "$MIFONT_DISABLED" = false ]; then
        ui_print "! HyperOS: check DisableMiFontOverlay and a running Zygisk loader."
    fi
    return 0
)

install_backend || abort "! Sound_And_Emoji_IOS: backend installation failed."
