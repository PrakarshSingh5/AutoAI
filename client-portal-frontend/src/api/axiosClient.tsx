import axios from "axios";

const apiClient = axios.create({
   baseURL: "http://localhost:5001/api",
   withCredentials: true, // Enable sending cookies with requests
});

// No need for Authorization header anymore - cookies are sent automatically

export default apiClient;
