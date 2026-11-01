import axiosRoot from 'axios';
import { readToken } from '../contexts/auth.js';

const baseUrl = import.meta.env.VITE_API_URL;

export const axios = axiosRoot.create({
  baseURL: baseUrl,
  headers: {
    'Cache-Control': 'no-cache',
  },
});

// Every request carries the token of the signed-in user
axios.interceptors.request.use((config) => {
  const token = readToken();

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  return config;
});

export async function getAll(url) {
  const { data } = await axios.get(url);
  return data.items;
}

/** A page of a list: { items, total }. */
export async function getPage(url) {
  const { data } = await axios.get(url);
  return data;
}

export async function getById(url) {
  const { data } = await axios.get(url);
  return data;
}

export const post = async (url, { arg }) => {
  const { data } = await axios.post(url, arg);
  return data;
};

export const deleteById = async (url, { arg: id }) => {
  await axios.delete(`${url}/${id}`);
};

// Uploads one file as multipart form data (field "file"); onProgress gets 0-100
export const putFile = async (url, { arg: { path, file, onProgress } }) => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await axios.put(`${url}/${path}`, form, {
    onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
  });
  return data;
};

export const put = async (url, { arg }) => {
  const { data } = await axios.put(url, arg);
  return data;
};

export const patch = async (url, { arg: { id, ...body } }) => {
  const { data } = await axios.patch(`${url}/${id}`, body);
  return data;
};
