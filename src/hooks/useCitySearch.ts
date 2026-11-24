import { useEffect, useState } from 'react';

const CITY_API = 'https://countries.dev/cities';

export const useCitySearch = (query: string) => {
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | undefined;
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setCities([]);
      setLoading(false);
      setError('');
      return;
    }

    setCities([]);
    setLoading(true);
    setError('');

    const timeout = setTimeout(async () => {
      controller = new AbortController();

      try {
        const url =
          `${CITY_API}?q=${encodeURIComponent(trimmedQuery)}` +
          '&country=IN&limit=10';
        const response = await fetch(url, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(`City search failed with status ${response.status}`);
        }

        const result: unknown = await response.json();
        const results = Array.isArray(result)
          ? Array.from(
              new Set(
                result
                  .map(city => {
                    if (typeof city === 'string') {
                      return city.trim();
                    }

                    if (city && typeof city === 'object') {
                      const cityRecord = city as {
                        name?: unknown;
                        asciiName?: unknown;
                      };
                      const name =
                        typeof cityRecord.name === 'string'
                          ? cityRecord.name
                          : cityRecord.asciiName;
                      return typeof name === 'string' ? name.trim() : '';
                    }

                    return '';
                  })
                  .filter(Boolean),
              ),
            )
          : [];

        if (!cancelled) {
          setCities(results);
        }
      } catch (searchError) {
        if (
          !cancelled &&
          !(searchError instanceof Error && searchError.name === 'AbortError')
        ) {
          setError('Unable to search cities. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller?.abort();
    };
  }, [query]);

  return { cities, loading, error };
};
