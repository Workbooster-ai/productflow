import { QueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchInterval: 10000, // Auto-refresh data every 10 seconds
            refetchOnWindowFocus: true,
            retry: 1,
        },
    },
});


export default queryClient;
