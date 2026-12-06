#!/system/bin/sh
MODDIR=${0%/*}
. "$MODDIR/lib/common.sh" || exit 1

result=0
if [ -d "$STATE_DIR" ]; then
    lock_wait || result=1
fi
watcher_apply 0 || result=1
dynamic_fonts_apply 0 || result=1
migrate_legacy
gms_restore || result=1
restore_meta_fonts restore || result=1
nm_snapshot
if [ "$ENGINE_TYPE" = nomount ] &&
    { [ "$INJECTED_FILES" -gt 0 ] || [ "$RULE_COUNT" -gt 0 ] || [ -z "$RULE_LIST" ]; }; then
    "$NM" module unload "$MODDIR" >/dev/null || result=1
fi
rm -rf "$STATE_DIR" || result=1
exit "$result"
