#!/system/bin/sh
MODDIR=${0%/*}
. "$MODDIR/lib/common.sh" || exit 1

case "${1-}" in
    --watch) watcher_loop ;;
    --boot)
        lock_wait || exit 0
        module_enabled "$MODDIR" || exit 0
        config_load
        migrate_legacy
        if [ "$LOCK_DYNAMIC_FONTS" = 1 ]; then
            dynamic_fonts_apply 1 || stage_log boot-completed "Dynamic font lock failed"
        fi
        if [ "$DISABLE_GMS_FONTS" = 1 ]; then
            gms_disable || stage_log boot-completed "Play Services font settings failed"
        fi
        if [ "$AUTO_PATCH_APPS" = 1 ]; then
            patch_apps boot || stage_log boot-completed "Some app patches failed"
        fi
        if [ "$WATCHER_DAEMON" = 1 ]; then
            watcher_apply 1 || stage_log boot-completed "Watcher start failed"
        fi
        ;;
    *)
        config_load
        stage_log service "Late-start stage reached"
        ;;
esac
exit 0
