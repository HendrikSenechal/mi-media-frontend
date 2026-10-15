import axiosRoot from 'axios';
import { JWT_TOKEN_KEY } from '../contexts/auth.js';

const baseUrl = import.meta.env.VITE_API_URL;

export const axios = axiosRoot.create({
  baseURL: baseUrl,
  headers: {
    'Cache-Control': 'no-cache',
  },
});

// Every request carries the token of the signed-in user
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem(JWT_TOKEN_KEY);

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  return config;
});

export async function getAll(url) {
  const { data } = await axios.get(url);
  return data.items;
}

export async function getById(url) {
  const { data } = await axios.get(url);
  return data;
}

export const post = async (url, { arg }) => {
  const { data } = await axios.post(url, arg);
  return data;
};
