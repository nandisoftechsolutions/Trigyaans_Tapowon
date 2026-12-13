import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000 // Increased to 60 seconds to allow Render backend to wake up
});

export async function createBooking(payload) {
  const { data } = await api.post('/bookings', payload);
  return data;
}