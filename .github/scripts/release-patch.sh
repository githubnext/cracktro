#!/bin/sh

exec gh workflow run release.yml --repo githubnext/cracktro --ref main --raw-field bump=patch
