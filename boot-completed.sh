#!/system/bin/sh
MODDIR=${0%/*}
. "$MODDIR/lib/common.sh" || exit 1
config_load
stage_log boot-completed "Boot completed"

if [ "$AUTO_PATCH_APPS$WATCHER_DAEMON$LOCK_DYNAMIC_FONTS$DISABLE_GMS_FONTS" != 0000 ] ||
    [ -f "$STATE_DIR/migrate-v2" ]; then
    /system/bin/sh "$MODDIR/service.sh" --boot </dev/null >/dev/null 2>&1 &
fi
exit 0
