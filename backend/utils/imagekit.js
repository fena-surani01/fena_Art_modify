// ImageKit over its REST API (Node 20 has fetch/FormData built in, so no SDK needed).
// Keys come from backend/.env: IMAGEKIT_PRIVATE_KEY, IMAGEKIT_FOLDER (optional).
const authHeader = () => {
    if (!process.env.IMAGEKIT_PRIVATE_KEY) {
        throw new Error('IMAGEKIT_PRIVATE_KEY is not set in backend/.env');
    }
    return 'Basic ' + Buffer.from(`${process.env.IMAGEKIT_PRIVATE_KEY}:`).toString('base64');
};

const ALLOWED = /^data:image\/(png|jpe?g|webp|gif);base64,/;
const MAX_BYTES = 5 * 1024 * 1024;

// file: data URL from the browser (FileReader.readAsDataURL). Returns { url, fileId }.
const uploadImage = async (file, fileName = 'image') => {
    if (typeof file !== 'string' || !ALLOWED.test(file)) {
        const err = new Error('Only PNG, JPG, WEBP or GIF images are allowed.');
        err.status = 400;
        throw err;
    }
    // base64 is ~4/3 of the real size
    if ((file.length - file.indexOf(',') - 1) * 0.75 > MAX_BYTES) {
        const err = new Error('Image must be 5 MB or smaller.');
        err.status = 400;
        throw err;
    }

    const form = new FormData();
    form.append('file', file);
    form.append('fileName', fileName);
    form.append('folder', process.env.IMAGEKIT_FOLDER || '/fenaria');

    const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
        method: 'POST',
        headers: { Authorization: authHeader() },
        body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`ImageKit upload failed: ${data.message || res.status}`);
    return { url: data.url, fileId: data.fileId };
};

// Best effort: a missing file on ImageKit should not block deleting the DB record
const deleteImage = async (fileId) => {
    if (!fileId) return;
    try {
        const res = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
            method: 'DELETE',
            headers: { Authorization: authHeader() }
        });
        if (!res.ok && res.status !== 404) console.error('ImageKit delete failed:', res.status);
    } catch (error) {
        console.error('ImageKit delete error:', error.message);
    }
};

module.exports = { uploadImage, deleteImage };
