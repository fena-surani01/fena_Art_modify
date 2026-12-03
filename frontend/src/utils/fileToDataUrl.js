// Reads a File from <input type="file"> as a base64 data URL; the backend uploads it to ImageKit
const fileToDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});

export default fileToDataUrl;
