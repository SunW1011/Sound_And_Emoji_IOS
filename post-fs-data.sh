#!/system/bin/sh
MODDIR=${0%/*}
. "$MODDIR/lib/common.sh" || exit 1
config_load
stage_log post-fs-data "Configuration loaded"
exit 0
