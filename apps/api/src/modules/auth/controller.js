import { AuthService } from './service.js';
import { setAuthCookies, clearAuthCookies } from './tokens.js';

export class AuthController {
  static async signup(req, res, next) {
    try {
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      const result = await AuthService.signup({
        ...req.body,
        deviceInfo,
      });

      setAuthCookies(res, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      const result = await AuthService.login({
        ...req.body,
        deviceInfo,
      });

      setAuthCookies(res, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies?.refresh_token || req.body?.refreshToken;
      const deviceInfo = req.headers['user-agent'] || 'unknown';

      const result = await AuthService.refresh({
        refreshToken,
        deviceInfo,
      });

      setAuthCookies(res, {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async logout(req, res, next) {
    try {
      const refreshToken = req.cookies?.refresh_token || req.body?.refreshToken;
      await AuthService.logout({ refreshToken });
      clearAuthCookies(res);

      res.status(200).json({
        success: true,
        message: 'Logged out successfully.',
      });
    } catch (err) {
      next(err);
    }
  }

  static async me(req, res) {
    res.status(200).json({
      success: true,
      data: {
        user: req.user,
        scope: req.scope,
      },
    });
  }

  static async requestEmailVerification(req, res, next) {
    try {
      const email = req.body?.email || req.user?.email;
      if (!email) {
        return res.status(400).json({ success: false, message: 'Email address is required.' });
      }
      const result = await AuthService.requestEmailVerification(email);
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  static async confirmEmailVerification(req, res, next) {
    try {
      const { token } = req.body;
      const result = await AuthService.confirmEmailVerification(token);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  static async requestPasswordReset(req, res, next) {
    try {
      const { email } = req.body;
      const result = await AuthService.requestPasswordReset(email);
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent.',
        ...result,
      });
    } catch (err) {
      next(err);
    }
  }

  static async confirmPasswordReset(req, res, next) {
    try {
      const { token, newPassword } = req.body;
      const result = await AuthService.confirmPasswordReset(token, newPassword);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
}
