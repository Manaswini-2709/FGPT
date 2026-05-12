// Network Configuration for FGPTI Backend
// Auto-updated on 17-07-2025  2:29:03.88

export const NETWORK_CONFIG = {
  current: { 
    name: "Auto-detected Network",
    ip: "192.168.0.101", 
    port: "8000" 
  },
  knownNetworks: [
    { 
      name: "Auto-detected Network",
      ip: "192.168.0.101", 
      port: "8000" 
    }
  ],
  discovery: {
    enabled: true,
    timeout: 3000,
    maxAttempts: 100,
    autoSave: true
  }
};

// Helper function to get backend URL
export const getBackendURL = (ip = null, port = "8000") => {
  const targetIP = ip || NETWORK_CONFIG.current.ip;
  return `http://${targetIP}:${port}`;
};

// Helper function to update current network
export const updateCurrentNetwork = (ip, name = "Unknown Network") => {
  NETWORK_CONFIG.current.ip = ip;
  NETWORK_CONFIG.current.name = name;
  console.log(`Network updated: ${name} (${ip})`);
};

