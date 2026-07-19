/**
 * Must run after `auth`. Blocks any user whose account status is not
 * 'approved' from hitting protected chat endpoints — this covers the case
 * where a user was blocked *after* their token was issued (JWT itself
 * doesn't expire on block, so we re-check status on every request).
 */
function checkStatus(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  switch (req.user.status) {
    case 'approved':
      return next();
    case 'pending':
      return res.status(403).json({ message: 'Awaiting admin approval', status: 'pending' });
    case 'rejected':
      return res
        .status(403)
        .json({ message: 'Your account request was rejected', status: 'rejected' });
    case 'blocked':
      return res
        .status(403)
        .json({ message: 'Your account has been temporarily blocked by the admin', status: 'blocked' });
    default:
      return res.status(403).json({ message: 'Account not approved' });
  }
}

module.exports = checkStatus;
