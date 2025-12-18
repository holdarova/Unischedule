// src/localApi/user.js

import { auth } from "./auth";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

class UserAPIClass {
  /**
   * GET CURRENT USER - From localStorage (no API call needed)
   */
  me() {
    return auth.me();
  }

  /**
   * UPDATE USER PROFILE
   */
  async update(userData) {
    try {
      const response = await auth.authenticatedFetch(`${BASE_URL}/users/me`, {
        method: "PUT",
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update profile");
      }

      const updatedUser = await response.json();

      // Update localStorage with new user data
      localStorage.setItem("user", JSON.stringify(updatedUser));

      return updatedUser;
    } catch (error) {
      console.error("Update profile error:", error);
      throw error;
    }
  }

  /**
   * GET USER BY ID (if you need it)
   */
  async getById(userId) {
    try {
      const response = await auth.authenticatedFetch(`${BASE_URL}/users/${userId}`, {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user");
      }

      return await response.json();
    } catch (error) {
      console.error("Get user error:", error);
      throw error;
    }
  }

  /**
   * LOGOUT - Delegate to auth
   */
  logout() {
    auth.logout();
  }
}

// Export singleton instance
export const UserApi = new UserAPIClass();
