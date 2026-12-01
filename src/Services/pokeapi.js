class PokeAPIResource {
  constructor(api, endpoint, url = null) {
    this.api = api;
    this.endpoint = endpoint;
    this.url = url ?? `${api.baseUrl}${endpoint}/`;
  }

  /**
   * Get one resource by ID or name.
   *
   * api.pokemon.get("pikachu")
   * api.pokemon.get(25)
   */
  async get(idOrName) {
    return this.api.request(
      `${this.url}${encodeURIComponent(idOrName)}/`
    );
  }

  /**
   * Get one page of resources.
   *
   * api.pokemon.list()
   * api.pokemon.list({ limit: 100, offset: 0 })
   */
  async list({ limit = 20, offset = 0 } = {}) {
    const url = new URL(this.url);

    url.searchParams.set("limit", limit);
    url.searchParams.set("offset", offset);

    return this.api.request(url.toString());
  }

  /**
   * Get references for EVERY resource from this endpoint.
   *
   * Returns:
   * [
   *   { name: "bulbasaur", url: "..." },
   *   { name: "ivysaur", url: "..." }
   * ]
   */
  async allRefs({ pageSize = 200 } = {}) {
    let url = new URL(this.url);

    url.searchParams.set("limit", pageSize);
    url.searchParams.set("offset", 0);

    const results = [];

    while (url) {
      const page = await this.api.request(url.toString());

      results.push(...page.results);

      url = page.next ? new URL(page.next) : null;
    }

    return results;
  }

  /**
   * Download the FULL details for every resource.
   *
   * WARNING:
   * This can result in hundreds/thousands of requests.
   */
  async all({ pageSize = 200, concurrency = 6 } = {}) {
    const refs = await this.allRefs({ pageSize });

    return this.api.fetchMany(
      refs.map(resource => resource.url),
      concurrency
    );
  }

  /**
   * Return how many resources exist.
   */
  async count() {
    const data = await this.list({
      limit: 1,
      offset: 0
    });

    return data.count;
  }
}


class PokeAPI {
  constructor({
    baseUrl = "https://pokeapi.co/api/v2/",
    cache = true
  } = {}) {
    this.baseUrl = baseUrl;
    this.cacheEnabled = cache;

    this.cache = new Map();
    this.resources = {};
  }

  /**
   * Initialize the client.
   *
   * Reads:
   * https://pokeapi.co/api/v2/
   *
   * and automatically creates resource handles.
   */
  async init() {
    const endpoints = await this.request(this.baseUrl);

    for (const [endpoint, url] of Object.entries(endpoints)) {
      // meta isn't a normal paginated resource
      if (endpoint === "meta") {
        continue;
      }

      this.register(endpoint, url);
    }

    /*
     * Currently documented but not advertised
     * by the API root.
     */
    if (!this.resources["item-price"]) {
      this.register(
        "item-price",
        `${this.baseUrl}item-price/`
      );
    }

    return this;
  }

  /**
   * Register an API resource.
   */
  register(endpoint, url) {
    const resource = new PokeAPIResource(
      this,
      endpoint,
      url
    );

    this.resources[endpoint] = resource;

    /*
     * Convert:
     *
     * pokemon-species -> pokemonSpecies
     * berry-firmness  -> berryFirmness
     * move-target     -> moveTarget
     */
    const propertyName = this.toCamelCase(endpoint);

    this[propertyName] = resource;

    return resource;
  }

  toCamelCase(value) {
    return value.replace(
      /-([a-z])/g,
      (_, letter) => letter.toUpperCase()
    );
  }

  /**
   * Generic GET.
   */
  async request(path) {
    const url = path.startsWith("http")
      ? path
      : `${this.baseUrl}${path.replace(/^\/+/, "")}`;

    if (this.cacheEnabled && this.cache.has(url)) {
      return this.cache.get(url);
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `PokéAPI ${response.status}: ${response.statusText}\n${url}`
      );
    }

    const data = await response.json();

    if (this.cacheEnabled) {
      this.cache.set(url, data);
    }

    return data;
  }

  /**
   * Fetch a collection of URLs without firing
   * thousands of requests simultaneously.
   */
  async fetchMany(urls, concurrency = 6) {
    const results = new Array(urls.length);

    let index = 0;

    const worker = async () => {
      while (true) {
        const currentIndex = index++;

        if (currentIndex >= urls.length) {
          break;
        }

        results[currentIndex] =
          await this.request(urls[currentIndex]);
      }
    };

    const workerCount = Math.min(
      concurrency,
      urls.length
    );

    await Promise.all(
      Array.from(
        { length: workerCount },
        () => worker()
      )
    );

    return results;
  }

  /**
   * Special Pokémon encounters endpoint:
   *
   * /pokemon/{id or name}/encounters
   */
  async pokemonEncounters(idOrName) {
    return this.request(
      `pokemon/${encodeURIComponent(idOrName)}/encounters`
    );
  }

  /**
   * Access an endpoint using its raw API name.
   *
   * api.resource("pokemon-species")
   */
  resource(endpoint) {
    const resource = this.resources[endpoint];

    if (!resource) {
      throw new Error(
        `Unknown PokéAPI endpoint: ${endpoint}`
      );
    }

    return resource;
  }

  /**
   * Show every registered endpoint.
   */
  endpoints() {
    return Object.keys(this.resources);
  }

  clearCache() {
    this.cache.clear();
  }
}

export { PokeAPI };