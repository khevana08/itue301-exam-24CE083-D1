import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(() => {
    const savedToken = localStorage.getItem('sp_token');
    const savedCustomer = localStorage.getItem('sp_customer');
    const customer = savedCustomer ? JSON.parse(savedCustomer) : null;
    return {
      customer,
      token: savedToken || null,
      role: customer ? customer.role : null,
    };
  });

  const login = (customerData, jwtToken) => {
    localStorage.setItem('sp_token', jwtToken);
    localStorage.setItem('sp_customer', JSON.stringify(customerData));
    setAuth({
      customer: customerData,
      token: jwtToken,
      role: customerData?.role || null,
    });
  };

  const logout = () => {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_customer');
    setAuth({
      customer: null,
      token: null,
      role: null,
    });
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
