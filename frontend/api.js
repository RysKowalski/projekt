const TOKEN_KEY = "access_token";

export const API = (() => {
  let accessToken = localStorage.getItem(TOKEN_KEY);

  function setToken(token) {
    accessToken = token;

    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  async function login(username, password) {
    const response = await fetch("/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username,
        password,
      }),
    });

    if (!response.ok) {
      throw new Error(`Login failed: ${response.status}`);
    }

    const data = await response.json();

    setToken(data.access_token);

    return data;
  }

  function logout() {
    setToken(null);
  }

  /**
  * @returns {Promise<{"id": number, "username": string, "created": string}>}
  */
  async function userInfo() {
    return get("/api/me")
  }

  /**
  * @returns {Promise<number>}
  */
  async function register(username, password) {
    return post("/api/register", { username: username, password: password })
  }

  /**
  * @returns {Promise<null>}
  */
  async function deleteThisUser() {
    return deleteRequest("/api/delete_user")
  }

  /**
  * @returns {Promise<{"id": number}>}
  */
  async function createProject(name) {
    return post("/api/create_project", { name: name })
  }

  /**
  * @returns {Promise<null>}
  */
  async function deleteProject(project_id) {
    return deleteRequest("/api/delete_project", { project_id: project_id })
  }


  /**
  * @returns {Promise<Array<{"id": number, "name": string}>>}
  */
  async function projectList() {
    return get("/api/project_list")
  }

  /**
  * @returns {Promise<{"id": number, "name": string, "edited": string, "created": string}>}
  */
  async function project(project_id) {
    return get("/api/project", { id: project_id })
  }

  /**
  * @returns {Promise<null>}
  */
  async function updateBitmaps(project_id, bitmaps) {
    return put("/api/bitmaps", { bitmaps: bitmaps, project_id: { id: project_id } })
  }

  /**
  * @returns {Promise<\{string: Array<Array<Array<boolean, number>>>\}>}
  */
  async function projectBitmaps(project_id) {
    return get("/api/bitmaps", { id: project_id })
  }

  /**
   * @param {number} project_id
   * @returns {Promise<Blob>}
   */
  async function downloadFont(project_id) {
    return get("/api/ttf", { project_id }, { responseType: "blob" });
  }

  async function request(url, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      throw new Error("Not authenticated. Call login() first.");
    }

    accessToken = token;

    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      logout();
      throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    if (response.status === 204) {
      return null;
    }

    if (options.responseType === "blob") {
      return response.blob();
    }

    return response.json();
  }

  async function get(url, params = {}, options = {}) {
    const query = new URLSearchParams(params);
    const separator = url.includes("?") ? "&" : "?";

    return request(query.size ? `${url}${separator}${query}` : url, { ...options, method: "GET" })
  }

  async function post(url, body, options = {}) {
    return request(url, {
      ...options,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      body: JSON.stringify(body),
    })
  }

  async function put(url, body, options = {}) {
    return request(url, {
      ...options,
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      body: JSON.stringify(body),
    })
  }

  async function deleteRequest(url, options = {}) {
    return request(url, {
      ...options,
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      body: JSON.stringify(body),
    })
  }

  return {
    login,
    logout,
    register,
    userInfo,
    deleteThisUser,
    createProject,
    deleteProject,
    projectList,
    project,
    updateBitmaps,
    projectBitmaps,
    request,
    downloadFont,
    get,
    post,
    deleteRequest
  };
})();
