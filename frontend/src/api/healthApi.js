import axiosClient from './axiosClient';

export const checkApiHealth = () => axiosClient.get('/health');