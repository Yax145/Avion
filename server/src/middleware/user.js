export function attachUser(req, _res, next) {
  // ensure req.session exists and expose a lightweight user object
  if (req.session && req.session.user) {
    req.user = req.session.user;
  }
  next();
}
