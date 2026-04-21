import axios from 'axios';

// Pull keys from your .env file
const PINATA_API_KEY = import.meta.env.VITE_PINATA_API_KEY;
const PINATA_API_SECRET = import.meta.env.VITE_PINATA_API_SECRET;

export const uploadToIPFS = async (title, content, authorAddress) => {
    const url = `https://api.pinata.cloud/pinning/pinJSONToIPFS`;

    // We package the article data into a neat JSON object
    const body = {
        title: title,
        content: content,
        author: authorAddress,
        timestamp: new Date().toISOString()
    };

    try {
        const response = await axios.post(url, body, {
            headers: {
                pinata_api_key: PINATA_API_KEY,
                pinata_secret_api_key: PINATA_API_SECRET,
            }
        });
        
        // Returns the CID (Hash) of the uploaded JSON
        return response.data.IpfsHash; 
    } catch (error) {
        console.error("Error uploading to Pinata:", error);
        throw new Error("Failed to upload to IPFS");
    }
};