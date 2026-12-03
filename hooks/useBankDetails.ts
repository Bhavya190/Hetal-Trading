import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

export interface BankDepartmentDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountName: string;
  upiId: string;
  qrPath: string;
}

export interface UniversalBankDetails {
  gst: BankDepartmentDetails;
  expense: BankDepartmentDetails;
}

export const DEFAULT_BANK_DETAILS: UniversalBankDetails = {
  gst: {
    bankName: 'HDFC Bank',
    accountNumber: '50200012345678',
    ifscCode: 'HDFC0001234',
    accountName: 'Hetal Trading Co. (GST)',
    upiId: 'hetaltrading.gst@hdfcbank',
    qrPath: '/qr-gst.svg',
  },
  expense: {
    bankName: 'ICICI Bank',
    accountNumber: '001105987654',
    ifscCode: 'ICIC0000011',
    accountName: 'Hetal Trading Co. (Expense)',
    upiId: 'hetaltrading.expense@icici',
    qrPath: '/qr-expense.svg',
  },
};

export function useBankDetails() {
  const queryClient = useQueryClient();

  const query = useQuery<UniversalBankDetails>({
    queryKey: ['bankDetails'],
    queryFn: async () => {
      const res = await axios.get('/api/settings/bank-details');
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 mins
  });

  const updateMutation = useMutation({
    mutationFn: async (newDetails: UniversalBankDetails) => {
      const res = await axios.put('/api/settings/bank-details', newDetails);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['bankDetails'], data);
      queryClient.invalidateQueries({ queryKey: ['bankDetails'] });
    },
  });

  return {
    bankDetails: query.data || DEFAULT_BANK_DETAILS,
    isLoading: query.isLoading,
    updateBankDetails: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  };
}
