// src/localApi/auth.js

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

class AuthAPI {
  /**
   * REGISTER - Create new account
   */
  async register(username, email, password) {
    try {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: "POST",
        mode: "cors", // Explicitly set CORS mode
        credentials: "include", // Include credentials
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          username,
          email,
          password,
        }),
      });

      // Check if response has content
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response. Check backend CORS and response format.");
      }

      const text = await response.text();

      if (!text) {
        throw new Error("Empty response from server");
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error("Failed to parse response:", text);
        throw new Error("Invalid JSON response from server");
      }

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      // Store tokens (backend sends "token" not "accessToken")
      localStorage.setItem("access_token", data.token);
      localStorage.setItem("refresh_token", data.refreshToken);

      // Decode and store user info from access token
      const userInfo = this.decodeToken(data.token);
      localStorage.setItem("user", JSON.stringify({
        email: userInfo.sub || userInfo.email,
        username: username,
        full_name: username,
        created_date: new Date().toISOString()
      }));

      return data;
    } catch (error) {
      console.error("Registration error:", error);
      throw error;
    }
  }

  /**
   * LOGIN - Authenticate user
   */
  async login(email, password) {
    try {
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        mode: "cors", // Explicitly set CORS mode
        credentials: "include", // Include credentials
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      // Check if response has content
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response. Check backend CORS and response format.");
      }

      const text = await response.text();

      if (!text) {
        throw new Error("Empty response from server");
      }

      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error("Failed to parse response:", text);
        throw new Error("Invalid JSON response from server");
      }

      if (!response.ok) {
        throw new Error(data.message || "Login failed - Invalid email or password");
      }

      // Store tokens (backend sends "token" not "accessToken")
      localStorage.setItem("access_token", data.token);
      localStorage.setItem("refresh_token", data.refreshToken);

      // Decode and store user info from access token
      const userInfo = this.decodeToken(data.token);
      localStorage.setItem("user", JSON.stringify({
        email: userInfo.sub || userInfo.email,
        username: userInfo.username || email.split('@')[0],
        full_name: userInfo.username || email.split('@')[0],
        created_date: new Date().toISOString()
      }));

      return data;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  }

  /**
   * REFRESH TOKEN - Get new access token
   */
  async refreshToken() {
    try {
      const refreshToken = localStorage.getItem("refresh_token");

      if (!refreshToken) {
        throw new Error("No refresh token found");
      }

      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${refreshToken}`,
        },
      });

      if (!response.ok) {
        // If refresh fails, logout user
        this.logout();
        throw new Error("Session expired. Please login again.");
      }

      const data = await response.json();

      // Update tokens (backend sends "token" not "accessToken")
      localStorage.setItem("access_token", data.token);
      localStorage.setItem("refresh_token", data.refreshToken);

      // Update user info
      const userInfo = this.decodeToken(data.token);
      const existingUser = this.me();
      localStorage.setItem("user", JSON.stringify({
        ...existingUser,
        email: userInfo.sub || userInfo.email,
        username: userInfo.username || existingUser.username
      }));

      return data;
    } catch (error) {
      console.error("Token refresh error:", error);
      this.logout();
      throw error;
    }
  }

  /**
   * LOGOUT - Clear all auth data
   */
  logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");

    // Redirect to login
    window.location.href = "/login";
  }

  /**
   * GET CURRENT USER - From localStorage
   */
  me() {
    const userStr = localStorage.getItem("user");
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch (error) {
      console.error("Error parsing user data:", error);
      return null;
    }
  }

  /**
   * CHECK IF AUTHENTICATED
   */
  isAuthenticated() {
    const token = localStorage.getItem("access_token");
    if (!token) return false;

    // Check if token is expired
    try {
      const decoded = this.decodeToken(token);
      const now = Date.now() / 1000;
      return decoded.exp > now;
    } catch (error) {
      return false;
    }
  }

  /**
   * GET ACCESS TOKEN
   */
  getAccessToken() {
    return localStorage.getItem("access_token");
  }

  /**
   * DECODE JWT TOKEN (without verification - just parse payload)
   */
  decodeToken(token) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );

      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error("Error decoding token:", error);
      return null;
    }
  }

  /**
   * MAKE AUTHENTICATED REQUEST
   * Automatically adds Authorization header and handles token refresh
   */
  async authenticatedFetch(url, options = {}) {
    let accessToken = this.getAccessToken();

    // Check if token is expired
    if (accessToken) {
      const decoded = this.decodeToken(accessToken);
      const now = Date.now() / 1000;

      // If token expires in less than 5 minutes, refresh it
      if (decoded.exp - now < 300) {
        try {
          await this.refreshToken();
          accessToken = this.getAccessToken();
        } catch (error) {
          console.error("Failed to refresh token:", error);
        }
      }
    }

    // Add Authorization header
    const headers = {
      ...options.headers,
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // If 401 Unauthorized, try to refresh token once
      if (response.status === 401) {
        try {
          await this.refreshToken();
          accessToken = this.getAccessToken();

          // Retry request with new token
          const retryResponse = await fetch(url, {
            ...options,
            headers: {
              ...options.headers,
              "Authorization": `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          });

          return retryResponse;
        } catch (refreshError) {
          console.error("Failed to refresh token on 401:", refreshError);
          this.logout();
          throw new Error("Session expired. Please login again.");
        }
      }

      return response;
    } catch (error) {
      console.error("Authenticated fetch error:", error);
      throw error;
    }
  }
}

// Export singleton instance
export const auth = new AuthAPI();
