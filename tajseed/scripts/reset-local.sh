#!/bin/sh
# يمسح القاعدة المحلية فقط ثم يعيد إنشاءها
rm -rf .wrangler/state && npx wrangler d1 migrations apply DB --local
