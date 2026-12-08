-- Match the canonical URL comparison used by approved metadata imports.
CREATE UNIQUE INDEX problem_source_canonical_url ON problem_sources (rtrim(url, '/'));
