// Handles file uploads for message attachments: images (spec 3.5) and
// voice notes (WhatsApp-style enhancement). Defaults to local disk storage
// at server/uploads, served statically at /uploads/<filename>. Swap in
// Cloudinary via config/cloudinary.js if desired.

exports.uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided' });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.status(201).json({ url: `${baseUrl}/uploads/${req.file.filename}` });
};

exports.uploadAudio = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No audio file provided' });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.status(201).json({ url: `${baseUrl}/uploads/${req.file.filename}` });
};
