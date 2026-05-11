const AUTH = "/api/users/auth";

export const ENDPOINTS = {
  auth: {
    login:              `${AUTH}/login/`,
    logout:             `${AUTH}/logout/`,
    me:                 `${AUTH}/me/`,
    register:           `${AUTH}/register/`,
    checkAuth:          `${AUTH}/check/`,
    changePassword:     `${AUTH}/change-password/`,
    forgotPassword:     `${AUTH}/forgot-password/`,
    resetPassword:      `${AUTH}/reset-password/`,
    changeStatus:       `${AUTH}/change-status/`,
    refreshToken:       `${AUTH}/refresh/`,
    verifyEmail:        `${AUTH}/verify-email/`,
    resendVerification: `${AUTH}/resend-verification/`,
  },
  users: {
    list:   "/api/users/users/",
    detail: (id: number) => `/api/users/users/${id}/`,
  },
};