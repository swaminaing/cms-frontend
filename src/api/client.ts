import axios from 'axios'

const api = axios.create({
  baseURL: 'http://192.168.1.3/cms-api/public',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default api
