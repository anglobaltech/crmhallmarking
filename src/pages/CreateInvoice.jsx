import React, { useState, useEffect } from 'react';
import client from '../api/client';

export default function CreateInvoice({ onBack }) {
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  
  // Header state
  const [saleType, setSaleType] = useState('Cash');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [receiptNumber, setReceiptNumber] = useState('');
  const [receiptDate, setReceiptDate] = useState('');
  const [stateOfSupply, setStateOfSupply] = useState('Delhi');

  // Hallmarking & Centre Optional Meta
  const [bisLogoPosition, setBisLogoPosition] = useState('left');
  const [sacCode, setSacCode] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');

  // Weight & Assay Summary (optional)
  const [weightReceived, setWeightReceived] = useState('');
  const [weightDelivered, setWeightDelivered] = useState('');
  const [weightResidue, setWeightResidue] = useState('');
  const [weightWastage, setWeightWastage] = useState('');
  const [weightReturned, setWeightReturned] = useState('');

  // Items state
  const [items, setItems] = useState([
    {
      id: 1,
      item_name: '',
      declared_purity: '',
      calculated_purity: '',
      qty_received: '',
      qty_melted: '',
      qty_rejected: '',
      quantity: 1,
      price_per_unit: '',
      is_tax_inclusive: false,
      discount_pct: '',
      discount_amt: '',
      amount: 0
    }
  ]);

  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [amountPaid, setAmountPaid] = useState('');
  const [sgstPct, setSgstPct] = useState('');
  const [cgstPct, setCgstPct] = useState('');
  const [igstPct, setIgstPct] = useState('');
  const [incidentalCharges, setIncidentalCharges] = useState('');
  
  // Additional Features state
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  
  // Totals state
  const [roundOff, setRoundOff] = useState('');
  const [totals, setTotals] = useState({ subtotal: 0, total_discount: 0, total_tax: 0, sgst: 0, cgst: 0, igst: 0, grand_total: 0 });

  useEffect(() => {
    // Generate an invoice number
    setInvoiceNumber('INV-' + Math.floor(10000 + Math.random() * 90000));
    
    // Fetch customers
    client.get('/customer')
      .then(res => setCustomers(res.data.data || res.data))
      .catch(err => console.error('Failed to fetch customers', err));
  }, []);

  // Recalculate totals whenever items, roundOff, GST percentages, or incidentalCharges changes
  useEffect(() => {
    let sub = 0;
    let disc = 0;
    
    items.forEach(item => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.price_per_unit) || 0;
      const baseTotal = qty * price;
      
      let rowDiscAmt = parseFloat(item.discount_amt) || 0;
      if (parseFloat(item.discount_pct) > 0) {
        rowDiscAmt = baseTotal * (parseFloat(item.discount_pct) / 100);
      }
      
      sub += baseTotal;
      disc += rowDiscAmt;
    });
    
    const taxable = Math.max(0, sub - disc);
    const sgst = taxable * ((parseFloat(sgstPct) || 0) / 100);
    const cgst = taxable * ((parseFloat(cgstPct) || 0) / 100);
    const igst = taxable * ((parseFloat(igstPct) || 0) / 100);
    const effectiveTax = sgst + cgst + igst;
    const inc = parseFloat(incidentalCharges || 0);
    const rawTotal = taxable + effectiveTax + inc;
    const grand = rawTotal + parseFloat(roundOff || 0);
    
    setTotals({
      subtotal: sub,
      total_discount: disc,
      total_tax: effectiveTax,
      sgst,
      cgst,
      igst,
      grand_total: grand
    });
  }, [items, roundOff, sgstPct, cgstPct, igstPct, incidentalCharges]);

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    
    // Recalculate row
    const item = newItems[index];
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.price_per_unit) || 0;
    const baseTotal = qty * price;
    
    let rowDiscAmt = parseFloat(item.discount_amt) || 0;
    if (field === 'discount_pct' && value > 0) {
      rowDiscAmt = baseTotal * (parseFloat(value) / 100);
      item.discount_amt = rowDiscAmt.toFixed(2);
    } else if (field === 'discount_amt') {
      item.discount_pct = '';
    }
    
    item.amount = baseTotal - rowDiscAmt;
    
    setItems(newItems);
  };

  const addRow = () => {
    setItems([...items, { 
      id: Date.now(), item_name: '', declared_purity: '', calculated_purity: '',
      qty_received: '', qty_melted: '', qty_rejected: '',
      quantity: 1, price_per_unit: '', 
      is_tax_inclusive: false, discount_pct: '', discount_amt: '', amount: 0 
    }]);
  };

  const removeRow = (index) => {
    if (items.length > 1) {
      const newItems = [...items];
      newItems.splice(index, 1);
      setItems(newItems);
    }
  };

  const handleCustomerSelect = (e) => {
    const id = e.target.value;
    setCustomerId(id);
    if (id) {
      const cust = customers.find(c => c.id.toString() === id);
      if (cust) {
        setCustomerName(cust.name);
        setCustomerPhone(cust.phone || '');
        setBillingAddress(cust.address || '');
      }
    } else {
      setCustomerName('');
      setCustomerPhone('');
      setBillingAddress('');
    }
  };

  const handleSave = async () => {
    if (!customerName) {
      alert("Please enter customer name");
      return;
    }
    if (customerGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(customerGstin)) {
      alert("Please enter a valid 15-character GSTIN (e.g. 08AIDPS3807N1ZT)");
      return;
    }
    if (bankAccountNo && !/^\d{9,18}$/.test(bankAccountNo)) {
      alert("Please enter a valid Bank Account Number (9 to 18 digits)");
      return;
    }
    if (bankIfsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankIfsc)) {
      alert("Please enter a valid 11-character IFSC Code (e.g. ICIC0006883)");
      return;
    }
    if (items.some(i => !i.item_name)) {
      alert("Please enter item names for all rows");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        invoice_number: invoiceNumber,
        invoice_date: invoiceDate,
        receipt_number: receiptNumber || null,
        receipt_date: receiptDate || null,
        sale_type: saleType,
        customer_id: customerId,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_gstin: customerGstin || null,
        billing_address: billingAddress,
        shipping_address: shippingAddress,
        state_of_supply: stateOfSupply,
        subtotal: totals.subtotal,
        total_discount: totals.total_discount,
        total_tax: totals.total_tax,
        gst_type: (parseFloat(igstPct) || 0) > 0 && !(parseFloat(sgstPct) || 0) && !(parseFloat(cgstPct) || 0)
          ? 'IGST'
          : ((parseFloat(sgstPct) || 0) > 0 || (parseFloat(cgstPct) || 0) > 0 ? 'SGST_CGST' : 'NONE'),
        sgst: totals.sgst,
        cgst: totals.cgst,
        igst: totals.igst,
        sgst_pct: parseFloat(sgstPct) || 0,
        cgst_pct: parseFloat(cgstPct) || 0,
        igst_pct: parseFloat(igstPct) || 0,
        incidental_charges: parseFloat(incidentalCharges) || 0,
        round_off: parseFloat(roundOff) || 0,
        grand_total: totals.grand_total,
        status: paymentStatus, // Use explicit user selection instead of inferring from saleType
        image_url: imageUrl,
        description: description,
        linked_payment: 'Cash', // default since removed
        payment_amount: parseFloat(amountPaid) || 0,
        weight_received: weightReceived || null,
        weight_delivered: weightDelivered || null,
        weight_residue: weightResidue || null,
        weight_wastage: weightWastage || null,
        weight_returned: weightReturned || null,
        bank_account_no: bankAccountNo || null,
        bank_ifsc: bankIfsc || null,
        sac_code: sacCode || null,
        bis_logo_position: bisLogoPosition,
        items: items.map(i => ({
          ...i,
          quantity: parseFloat(i.quantity) || 0,
          price_per_unit: parseFloat(i.price_per_unit) || 0,
          discount_pct: parseFloat(i.discount_pct) || 0,
          discount_amt: parseFloat(i.discount_amt) || 0,
          amount: parseFloat(i.amount) || 0
        }))
      };

      await client.post('/billing/invoices', payload);
      alert('Invoice Saved Successfully!');
      if (onBack) onBack();
    } catch (err) {
      console.error(err);
      alert('Error saving invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
      {/* Header Bar */}
      <div style={{ background: '#F8F9FA', padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {onBack && (
            <button className="btn btn-outline btn-sm" onClick={onBack}>
              <i className="ti ti-arrow-left"></i> Back
            </button>
          )}
          <h2 style={{ fontSize: '18px', margin: 0, color: 'var(--text)' }}>Sale</h2>
          <div style={{ display: 'flex', background: '#E9ECEF', borderRadius: '20px', padding: '2px' }}>
            <div 
              style={{ padding: '4px 16px', borderRadius: '18px', fontSize: '12px', cursor: 'pointer', background: saleType === 'Credit' ? '#fff' : 'transparent', boxShadow: saleType === 'Credit' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none', color: saleType === 'Credit' ? 'var(--blue)' : '#666' }}
              onClick={() => setSaleType('Credit')}
            >Credit</div>
            <div 
              style={{ padding: '4px 16px', borderRadius: '18px', fontSize: '12px', cursor: 'pointer', background: saleType === 'Cash' ? 'var(--blue)' : 'transparent', boxShadow: saleType === 'Cash' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none', color: saleType === 'Cash' ? '#fff' : '#666' }}
              onClick={() => setSaleType('Cash')}
            >Cash</div>
          </div>
          
          <div style={{ width: '1px', height: '24px', background: 'var(--border)' }}></div>
          
          <div style={{ display: 'flex', background: '#E9ECEF', borderRadius: '20px', padding: '2px' }}>
            <div 
              style={{ padding: '4px 16px', borderRadius: '18px', fontSize: '12px', cursor: 'pointer', background: paymentStatus === 'Pending' ? '#fff' : 'transparent', boxShadow: paymentStatus === 'Pending' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none', color: paymentStatus === 'Pending' ? 'var(--red)' : '#666' }}
              onClick={() => setPaymentStatus('Pending')}
            >Pending</div>
            <div 
              style={{ padding: '4px 16px', borderRadius: '18px', fontSize: '12px', cursor: 'pointer', background: paymentStatus === 'Paid' ? 'var(--green)' : 'transparent', boxShadow: paymentStatus === 'Paid' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none', color: paymentStatus === 'Paid' ? '#fff' : '#666' }}
              onClick={() => setPaymentStatus('Paid')}
            >Paid</div>
          </div>
        </div>

        {/* BIS Logo Placement Option */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: '#555', fontWeight: 600 }}>BIS Logo:</span>
          <select
            value={bisLogoPosition}
            onChange={e => setBisLogoPosition(e.target.value)}
            style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
          >
            <option value="left">Top-Left</option>
            <option value="right">Top-Right</option>
            <option value="none">Do Not Show</option>
          </select>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {/* Customer & Invoice Details Top */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '28px', marginBottom: '24px' }}>
          {/* Left Side: Customer */}
          <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
              <div className="form-group" style={{ flex: '1 1 180px' }}>
                <label style={{ color: 'var(--red)' }}>Customer / M/S *</label>
                <input 
                  type="text" 
                  placeholder="Enter party / customer name..." 
                  value={customerName} 
                  onChange={e => setCustomerName(e.target.value)} 
                  style={{ width: '100%' }}
                />
              </div>
              <div className="form-group" style={{ flex: '1 1 160px' }}>
                <label>Phone No.</label>
                <div style={{ display: 'flex' }}>
                  <span style={{ padding: '8px 12px', background: '#F8F9FA', border: '1px solid var(--border)', borderRight: 'none', borderRadius: '4px 0 0 4px', color: '#666', height: '40px', display: 'flex', alignItems: 'center' }}>+91</span>
                  <input 
                    type="text" 
                    value={customerPhone} 
                    onChange={e => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} 
                    placeholder="10-digit number"
                    style={{ flex: 1, borderRadius: '0 4px 4px 0' }}
                  />
                </div>
              </div>
              <div className="form-group" style={{ flex: '1 1 160px' }}>
                <label>Party GSTIN (Optional)</label>
                <input 
                  type="text" 
                  maxLength={15}
                  placeholder="15-char GSTIN (e.g. 08AIDPS3807N1ZT)" 
                  value={customerGstin} 
                  onChange={e => setCustomerGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15))} 
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
              <div className="form-group" style={{ flex: '1 1 200px' }}>
                <label>Billing Address</label>
                <textarea rows="2" value={billingAddress} onChange={e => setBillingAddress(e.target.value)} placeholder="Will wrap cleanly on half page width..."></textarea>
              </div>
              <div className="form-group" style={{ flex: '1 1 200px' }}>
                <label>Shipping Address</label>
                <textarea rows="2" value={shippingAddress} onChange={e => setShippingAddress(e.target.value)}></textarea>
              </div>
            </div>
          </div>

          {/* Right Side: Invoice & Receipt Meta */}
          <div style={{ flex: '0 1 320px', minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ color: '#666', fontWeight: 500 }}>Invoice Number</label>
              <input type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} style={{ width: '150px', background: '#F8F9FA', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, textAlign: 'right' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ color: '#666', fontWeight: 500 }}>Invoice Date</label>
              <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} style={{ width: '150px', background: '#F8F9FA', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, textAlign: 'right' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ color: '#666', fontWeight: 500 }}>Receipt No. (Opt)</label>
              <input type="text" value={receiptNumber} onChange={e => setReceiptNumber(e.target.value)} placeholder="e.g. 29068173" style={{ width: '150px', background: '#F8F9FA', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, textAlign: 'right' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ color: '#666', fontWeight: 500 }}>Receipt Date (Opt)</label>
              <input type="date" value={receiptDate} onChange={e => setReceiptDate(e.target.value)} style={{ width: '150px', background: '#F8F9FA', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, textAlign: 'right' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ color: '#666', fontWeight: 500 }}>State of supply</label>
              <input 
                list="states-list"
                value={stateOfSupply} 
                onChange={e => setStateOfSupply(e.target.value)} 
                placeholder="Select or Type..."
                style={{ width: '150px', background: '#F8F9FA', border: 'none', borderBottom: '1px solid var(--border)', borderRadius: 0, textAlign: 'right', outline: 'none' }} 
              />
              <datalist id="states-list">
                <option value="Andhra Pradesh" />
                <option value="Arunachal Pradesh" />
                <option value="Assam" />
                <option value="Bihar" />
                <option value="Chhattisgarh" />
                <option value="Goa" />
                <option value="Gujarat" />
                <option value="Haryana" />
                <option value="Himachal Pradesh" />
                <option value="Jharkhand" />
                <option value="Karnataka" />
                <option value="Kerala" />
                <option value="Madhya Pradesh" />
                <option value="Maharashtra" />
                <option value="Manipur" />
                <option value="Meghalaya" />
                <option value="Mizoram" />
                <option value="Nagaland" />
                <option value="Odisha" />
                <option value="Punjab" />
                <option value="Rajasthan" />
                <option value="Sikkim" />
                <option value="Tamil Nadu" />
                <option value="Telangana" />
                <option value="Tripura" />
                <option value="Uttar Pradesh" />
                <option value="Uttarakhand" />
                <option value="West Bengal" />
                <option value="Andaman and Nicobar Islands" />
                <option value="Chandigarh" />
                <option value="Dadra and Nagar Haveli and Daman and Diu" />
                <option value="Delhi" />
                <option value="Jammu and Kashmir" />
                <option value="Ladakh" />
                <option value="Lakshadweep" />
                <option value="Puducherry" />
              </datalist>
            </div>
          </div>
        </div>

        {/* Optional Centre Bank / SAC Meta */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginBottom: '20px', padding: '12px 16px', background: '#F8F9FA', borderRadius: '8px', border: '1px solid var(--border)' }}>
          <div className="form-group" style={{ flex: '1 1 160px', marginBottom: 0 }}>
            <label style={{ fontSize: '12px' }}>SAC Code (Optional)</label>
            <input type="text" placeholder="e.g. 998346" value={sacCode} onChange={e => setSacCode(e.target.value)} style={{ width: '100%' }} />
          </div>
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label style={{ fontSize: '12px' }}>Bank Account No. (Optional)</label>
            <input type="text" maxLength={18} inputMode="numeric" placeholder="9-18 digits (e.g. 688305500538)" value={bankAccountNo} onChange={e => setBankAccountNo(e.target.value.replace(/\D/g, '').slice(0, 18))} style={{ width: '100%' }} />
          </div>
          <div className="form-group" style={{ flex: '1 1 160px', marginBottom: 0 }}>
            <label style={{ fontSize: '12px' }}>IFSC Code (Optional)</label>
            <input type="text" maxLength={11} placeholder="11-char IFSC (e.g. ICIC0006883)" value={bankIfsc} onChange={e => setBankIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))} style={{ width: '100%' }} />
          </div>
        </div>

        {/* Dynamic Table */}
        <div style={{ overflowX: 'auto', marginBottom: '20px', border: '1px solid var(--border)', borderRadius: '6px' }}>
          <table style={{ minWidth: '1050px', margin: 0 }}>
            <thead>
              <tr style={{ background: '#F1F3F5', fontSize: '11px' }}>
                <th style={{ width: '44px', textAlign: 'center' }}>#</th>
                <th style={{ width: '220px' }}>DESCRIPTION (ITEM)</th>
                <th style={{ width: '120px' }}>DECLARED PURITY<br/><small style={{fontWeight: 'normal', color:'#888'}}>H/M Purity</small></th>
                <th style={{ width: '120px' }}>CALC. PURITY<br/><small style={{fontWeight: 'normal', color:'#888'}}>Optional</small></th>
                <th style={{ width: '90px' }}>QTY. REC</th>
                <th style={{ width: '90px' }}>QTY. MELTED</th>
                <th style={{ width: '90px' }}>QTY. REJECT</th>
                <th style={{ width: '85px' }}>BILL QTY</th>
                <th style={{ width: '110px' }}>RATE</th>
                <th style={{ width: '145px', textAlign: 'center' }}>DISCOUNT<br/><span style={{display: 'flex', justifyContent: 'space-between', fontWeight: 'normal', color:'#888', fontSize: '10px'}}><span style={{flex:1}}>%</span><span style={{flex:1}}>AMT</span></span></th>
                <th style={{ width: '105px', textAlign: 'right' }}>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} style={{ background: '#fff' }}>
                  <td style={{ textAlign: 'center', padding: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '12px', color: '#888' }}>{idx + 1}</span>
                      <i className="ti ti-trash" style={{ cursor: 'pointer', color: 'var(--red)', fontSize: '14px' }} onClick={() => removeRow(idx)}></i>
                    </div>
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="text" value={item.item_name} onChange={e => handleItemChange(idx, 'item_name', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="e.g. MIX ORNAMENTS" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="text" value={item.declared_purity} onChange={e => handleItemChange(idx, 'declared_purity', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="e.g. 18K750" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="text" value={item.calculated_purity} onChange={e => handleItemChange(idx, 'calculated_purity', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="e.g. 750.2" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="number" value={item.qty_received} onChange={e => handleItemChange(idx, 'qty_received', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="0" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="number" value={item.qty_melted} onChange={e => handleItemChange(idx, 'qty_melted', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="0" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="number" value={item.qty_rejected} onChange={e => handleItemChange(idx, 'qty_rejected', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="0" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="number" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="0" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <input type="number" value={item.price_per_unit} onChange={e => handleItemChange(idx, 'price_per_unit', e.target.value)} style={{ border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff', width: '100%' }} placeholder="0" />
                  </td>
                  <td style={{ padding: '4px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input type="number" value={item.discount_pct} onChange={e => handleItemChange(idx, 'discount_pct', e.target.value)} style={{ width: '50%', border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff' }} placeholder="0" />
                      <input type="number" value={item.discount_amt} onChange={e => handleItemChange(idx, 'discount_amt', e.target.value)} style={{ width: '50%', border: '1px solid var(--border)', borderRadius: '4px', padding: '6px 8px', background: '#fff' }} placeholder="0" />
                    </div>
                  </td>
                  <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>
                    {item.amount ? item.amount.toFixed(2) : '0.00'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '8px 12px', background: '#fff', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <button className="btn btn-outline btn-sm" onClick={addRow} style={{ color: 'var(--blue)', borderColor: 'var(--blue)' }}>
              ADD ROW
            </button>
            <span style={{ fontWeight: 600, fontSize: '12px' }}>TOTAL QTY: {items.reduce((sum, i) => sum + (parseFloat(i.quantity) || 0), 0)}</span>
          </div>
        </div>

        {/* Footer Actions & Totals */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          
          <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Weight & Assay Summary (Only filled fields appear on bill) */}
            <div style={{ background: '#F8F9FA', padding: '14px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#333', marginBottom: '10px' }}>
                Weight &amp; Assay Details <span style={{ fontWeight: 400, color: '#888', fontSize: '11px' }}>(Optional — only filled fields appear on bill)</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', alignItems: 'end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '11px' }}>Weight of Article Received</label>
                  <input type="text" placeholder="e.g. 27.560 gm" value={weightReceived} onChange={e => setWeightReceived(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '11px' }}>Weight of Article Delivered</label>
                  <input type="text" placeholder="e.g. 27.060 gm" value={weightDelivered} onChange={e => setWeightDelivered(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '11px' }}>Weight of Residue Sample &amp; Cornet</label>
                  <input type="text" placeholder="e.g. 0.396 mgs" value={weightResidue} onChange={e => setWeightResidue(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '11px' }}>Weight of Wastage</label>
                  <input type="text" placeholder="e.g. 104 mgs" value={weightWastage} onChange={e => setWeightWastage(e.target.value)} style={{ width: '100%' }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ fontSize: '11px' }}>Total Weight Returned</label>
                  <input type="text" placeholder="e.g. 27.456 gm" value={weightReturned} onChange={e => setWeightReturned(e.target.value)} style={{ width: '100%' }} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label style={{ color: '#666', fontWeight: 500 }}>Description / Remarks</label>
              <textarea 
                rows="3" 
                placeholder="Enter invoice remarks, terms, or notes..." 
                value={description} 
                onChange={e => setDescription(e.target.value)}
                style={{ width: '100%', background: '#F8F9FA', border: '1px solid var(--border)', borderRadius: '6px', padding: '12px' }}
              />
            </div>
            
            <div className="form-group">
              <label style={{ color: '#666', fontWeight: 500 }}>Attachment (Image)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <input 
                  type="file" 
                  accept="image/*" 
                  id="invoice-image-upload" 
                  style={{ display: 'none' }} 
                  onChange={e => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (e) => setImageUrl(e.target.result);
                      reader.readAsDataURL(file);
                    }
                  }} 
                />
                <button 
                  className="btn btn-outline" 
                  onClick={() => document.getElementById('invoice-image-upload').click()}
                  style={{ width: 'fit-content' }}
                >
                  <i className="ti ti-upload"></i> {imageUrl ? 'Change Image' : 'Upload Image'}
                </button>
                {imageUrl && (
                  <div style={{ position: 'relative', width: '60px', height: '60px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <img src={imageUrl} alt="Attachment" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div 
                      style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(0,0,0,0.5)', color: '#fff', padding: '2px 4px', cursor: 'pointer', fontSize: '10px' }}
                      onClick={() => setImageUrl('')}
                    >
                      <i className="ti ti-x"></i>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div style={{ flex: '0 1 360px', minWidth: '300px', background: '#F8F9FA', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span style={{ color: '#666' }}>Subtotal</span>
              <span>₹ {totals.subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
              <span style={{ color: '#666' }}>Discount</span>
              <span>- ₹ {totals.total_discount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', gap: '8px' }}>
              <span style={{ color: '#666' }}>SGST (%)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={sgstPct}
                  onChange={e => setSgstPct(e.target.value)}
                  style={{ width: '64px', textAlign: 'right', padding: '3px 6px', border: '1px solid var(--border)', borderRadius: '4px', background: '#fff' }}
                />
                <span style={{ minWidth: '75px', textAlign: 'right' }}>+ ₹ {totals.sgst.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', gap: '8px' }}>
              <span style={{ color: '#666' }}>CGST (%)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={cgstPct}
                  onChange={e => setCgstPct(e.target.value)}
                  style={{ width: '64px', textAlign: 'right', padding: '3px 6px', border: '1px solid var(--border)', borderRadius: '4px', background: '#fff' }}
                />
                <span style={{ minWidth: '75px', textAlign: 'right' }}>+ ₹ {totals.cgst.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '13px', gap: '8px' }}>
              <span style={{ color: '#666' }}>IGST (%)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={igstPct}
                  onChange={e => setIgstPct(e.target.value)}
                  style={{ width: '64px', textAlign: 'right', padding: '3px 6px', border: '1px solid var(--border)', borderRadius: '4px', background: '#fff' }}
                />
                <span style={{ minWidth: '75px', textAlign: 'right' }}>+ ₹ {totals.igst.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px' }}>
              <span style={{ color: '#666' }}>Incidental Charges</span>
              <input type="number" step="0.01" placeholder="0" value={incidentalCharges} onChange={e => setIncidentalCharges(e.target.value)} style={{ width: '80px', textAlign: 'right', padding: '2px 6px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', fontSize: '13px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#666' }}>
                <input type="checkbox" checked={roundOff !== '' && parseFloat(roundOff) !== 0} onChange={e => setRoundOff(e.target.checked ? (Math.round(totals.subtotal - totals.total_discount + totals.total_tax + parseFloat(incidentalCharges || 0)) - (totals.subtotal - totals.total_discount + totals.total_tax + parseFloat(incidentalCharges || 0))).toFixed(2) : '')} />
                Round Off
              </label>
              <input type="number" step="0.01" placeholder="0" value={roundOff} onChange={e => setRoundOff(e.target.value)} style={{ width: '80px', textAlign: 'right', padding: '2px 6px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px dashed var(--border)', paddingTop: '12px', fontSize: '18px', fontWeight: 700 }}>
              <span>Total</span>
              <span>₹ {totals.grand_total.toFixed(2)}</span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', fontSize: '14px' }}>
              <span style={{ color: '#666', fontWeight: 500 }}>Amount Paid</span>
              <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: '1px solid var(--border)', borderRadius: '4px', padding: '4px 8px', width: '120px' }}>
                <span style={{ color: '#888', marginRight: '4px' }}>₹</span>
                <input 
                  type="number" 
                  value={amountPaid} 
                  onChange={e => setAmountPaid(e.target.value)} 
                  style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', textAlign: 'right', fontWeight: 600, padding: 0 }} 
                  placeholder="0.00"
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '14px' }}>
              <span style={{ color: '#666', fontWeight: 500 }}>Amount Pending</span>
              <span style={{ color: 'var(--red)', fontWeight: 600, fontSize: '16px' }}>
                ₹ {Math.max(0, totals.grand_total - (parseFloat(amountPaid) || 0)).toFixed(2)}
              </span>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>
                Share <i className="ti ti-chevron-down"></i>
              </button>
              <button className="btn btn-blue" style={{ flex: 2, justifyContent: 'center' }} onClick={handleSave} disabled={loading}>
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
