.PHONY: all embed clean distclean

# Build the html-embed HTML via Temml, to paste into the article.
#   make            # build sn-sweeps.embed.html
#   make distclean  # remove it

all: embed

embed: sn-sweeps.embed.html

sn-sweeps.embed.html: sn-sweeps-embed.mjs
	node $< > $@

clean:
	@:

distclean:
	@rm -f sn-sweeps.embed.html
