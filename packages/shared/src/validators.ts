export const phonePattern = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const productPattern = /^[A-Za-z0-9-]{3,20}$/;
export const orderPattern = /^DH[A-Z0-9]{6,18}$/;
export const normalizePhone = (value: string) =>
  value.trim().replace(/^\+84/, "0");
