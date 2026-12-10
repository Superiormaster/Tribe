const axios = require("axios");


const API_URL = (
  process.env.API_URL || ""
).trim().replace(/\/+$/, "");


const AUTH_TIMEOUT = 10000;


function createAuthenticatedApi(accessToken) {

  return axios.create({

    baseURL: API_URL,

    timeout: AUTH_TIMEOUT,

    headers: {
      Authorization: `Bearer ${accessToken}`,
    },

  });

}


// ==========================================
// SOCKET AUTHENTICATION MIDDLEWARE
// ==========================================

async function authenticate(socket, next) {

  try {

    if (!API_URL) {

      throw new Error(
        "API_URL is not configured."
      );

    }


    const user =
      socket.handshake.auth?.user;


    if (
      !user ||
      typeof user.token !== "string" ||
      !user.token.trim()
    ) {

      throw new Error(
        "Authentication credentials are missing."
      );

    }


    const api = createAuthenticatedApi(
      user.token
    );


    const response = await api.get(
      "/users/me/"
    );


    const verifiedUser = response.data;


    if (
      !verifiedUser ||
      !Number.isSafeInteger(
        Number(verifiedUser.id)
      ) ||
      Number(verifiedUser.id) <= 0
    ) {

      throw new Error(
        "Invalid authenticated user."
      );

    }


    // Attach verified identity.

    socket.user = {
      id: Number(verifiedUser.id),

      username:
        verifiedUser.username || "",

      avatar:
        verifiedUser.avatar || null,
    };


    socket.accessToken = user.token;

    socket.api = api;


    // Allow access token updates.

    socket.updateAccessToken = (
      newAccessToken
    ) => {

      if (
        typeof newAccessToken !== "string" ||
        !newAccessToken.trim()
      ) {
        return false;
      }

      socket.accessToken = newAccessToken;

      socket.api = createAuthenticatedApi(
        newAccessToken
      );

      return true;

    };


    return next();

  } catch (err) {

    console.error(
      "SOCKET AUTHENTICATION FAILED:",
      {
        message: err.message,
        status: err.response?.status,
      }
    );


    return next(
      new Error(
        "Authentication failed."
      )
    );

  }

}


module.exports = authenticate;