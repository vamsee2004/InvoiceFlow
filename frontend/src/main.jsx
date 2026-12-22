import { createRoot } from 'react-dom/client';
import './styles.css';
import Layout from './layout.jsx';
import { Landing, Login, Register } from './public.jsx';
import { Dashboard, Invoices, Clients, Expenses } from './lists.jsx';
import { CreateInvoice, ViewInvoice, RecordPayment, Settings, Subscribe } from './forms.jsx';

const pages = {
  landing: Landing, login: Login, register: Register,
  dashboard: Dashboard, invoices: Invoices, clients: Clients, expenses: Expenses,
  createInvoice: CreateInvoice, viewInvoice: ViewInvoice, recordPayment: RecordPayment,
  settings: Settings, subscribe: Subscribe,
};

const read = (id) => JSON.parse(document.getElementById(id).textContent);
const shell = read('shell-data');
const { page, ...data } = read('page-data');
const Page = pages[page];

createRoot(document.getElementById('root')).render(
  <Layout shell={shell} page={page}>
    <Page {...data} shell={shell} />
  </Layout>
);
