.PHONY: start test clean clean-apply
start:
	sh ./start.sh
test:
	node --test

# Local cleanup (no outside dependencies). Dry run lists junk; nothing is deleted.
clean:
	node scripts/clean.mjs

clean-apply:
	node scripts/clean.mjs --apply
