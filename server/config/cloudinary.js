// Optional Cloudinary integration.
// This project defaults to local disk storage (server/uploads) so it works
// fully self-hosted with zero external accounts. If you'd rather use
// Cloudinary's free tier (CDN-backed image hosting), do this:
//
//   1. npm install cloudinary multer-storage-cloudinary
//   2. Fill in CLOUDINARY_* vars in .env
//   3. In controllers/uploadController.js, swap the local multer storage
//      engine for the CloudinaryStorage engine using the config below.
//
// Left as a stub so the app has zero hard dependency on Cloudinary out of
// the box, per the spec's "either/or" storage requirement (section 5.4).

const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

let cloudinary = null;

if (isConfigured) {
  // Lazily require so the app doesn't crash if the package isn't installed
  // and the user is sticking with local disk storage.
  try {
    cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  } catch (e) {
    console.warn(
      '[cloudinary] CLOUDINARY_* env vars are set but the `cloudinary` package is not installed. Falling back to local disk storage.'
    );
  }
}

module.exports = { cloudinary, isConfigured: isConfigured && Boolean(cloudinary) };
