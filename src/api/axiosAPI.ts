import axios from "axios";


const axiosAPI = axios.create({
    baseURL:process.env.REACT_APP_API_URL,
})


// Thêm một bộ đón chặn request
axiosAPI.interceptors.request.use(
   function (config) {
      // Làm gì đó trước khi request dược gửi đi
      return config;
   },
   function (error) {
      // Làm gì đó với lỗi request
      return Promise.reject(error);
   }
);

// Thêm một bộ đón chặn response
axiosAPI.interceptors.response.use(
   function (response : any) {
      // Bất kì mã trạng thái nào nằm trong tầm 2xx đều khiến hàm này được trigger
      // Làm gì đó với dữ liệu response
      return response;
   },
   function (error) {
      // Bất kì mã trạng thái nào lọt ra ngoài tầm 2xx đều khiến hàm này được trigger\
      // Làm gì đó với lỗi response
      return Promise.reject(error?.message);
   }
);

export default axiosAPI;
