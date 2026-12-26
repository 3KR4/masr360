import { FaCreditCard, FaMoneyBillWave, FaWallet } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";

const ICONS = {
  cash: FaMoneyBillWave,
  cash_on_delivery: FaMoneyBillWave,
  on_delivery: FaMoneyBillWave,
  credits: CoinIcon,
  wallet: FaWallet,
};

/** Icon for an order's payment method (`toKey(order.paymentMethod)`). */
export default function PaymentIcon({ method }) {
  const Icon = ICONS[method] || FaCreditCard;
  return <Icon aria-hidden="true" />;
}
