import React from 'react';
import { getImageUrl } from '../api/client';

export default function PrintReceipt({ invoice, innerRef, userContext }) {
  if (!invoice) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatMoney = (amt) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(parseFloat(amt) || 0);
  };

  const hasVal = (v) => v !== null && v !== undefined && String(v).trim() !== '';

  const centreName = userContext?.tenant_name || 'Hallmarking Centre';
  const centreLicence = userContext?.bis_licence || '';
  const centreAddress = userContext?.tenant_address || '';
  const centreGstin = userContext?.gst_number || '';
  const centreEmail = userContext?.email || '';
  const centreMobile = userContext?.mobile || '';

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const bisPos = invoice.bis_logo_position || 'left';

  // Determine which optional columns have at least one filled value
  const showDeclaredPurity = items.some(i => hasVal(i.declared_purity));
  const showCalculatedPurity = items.some(i => hasVal(i.calculated_purity));
  const showQtyReceived = items.some(i => hasVal(i.qty_received));
  const showQtyMelted = items.some(i => hasVal(i.qty_melted));
  const showQtyRejected = items.some(i => hasVal(i.qty_rejected));
  const showQtyHallmarked = items.some(i => hasVal(i.qty_hallmarked));
  const showBillQty = items.some(i => hasVal(i.quantity)) && (!showQtyHallmarked || items.some(i => Number(i.quantity) !== Number(i.qty_hallmarked) || (i.unit && i.unit !== 'NONE')));
  const showDiscountCol = items.some(i => parseFloat(i.discount_amt) > 0 || parseFloat(i.discount_pct) > 0);

  // Weight summary rows (only filled ones)
  const weightRows = [
    { label: 'Weight of Article Received', val: invoice.weight_received },
    { label: 'Weight of Article Delivered', val: invoice.weight_delivered },
    { label: 'Weight of Residue Sample and Cornet', val: invoice.weight_residue },
    { label: 'Weight of Wastage', val: invoice.weight_wastage },
    { label: 'Total Weight Returned', val: invoice.weight_returned },
  ].filter(r => hasVal(r.val));

  const subtotal = parseFloat(invoice.subtotal) || 0;
  const discount = parseFloat(invoice.total_discount) || 0;
  const totalTax = parseFloat(invoice.total_tax) || 0;
  const sgst = parseFloat(invoice.sgst) || 0;
  const cgst = parseFloat(invoice.cgst) || 0;
  const igst = parseFloat(invoice.igst) || 0;
  const sgstPct = parseFloat(invoice.sgst_pct) || 0;
  const cgstPct = parseFloat(invoice.cgst_pct) || 0;
  const igstPct = parseFloat(invoice.igst_pct) || 0;
  const incidental = parseFloat(invoice.incidental_charges) || 0;
  const roundOff = parseFloat(invoice.round_off) || 0;
  const grandTotal = parseFloat(invoice.grand_total || invoice.amount) || 0;
  const paidAmt = parseFloat(invoice.payment_amount) || 0;
  const pendingAmt = Math.max(0, grandTotal - paidAmt);

  const renderBisLogo = () => (
    <img
      src="/bis-logo.webp"
      alt="BIS Logo"
      style={{ width: '92px', maxHeight: '72px', objectFit: 'contain' }}
    />
  );

  const renderCentreLogo = () => (
    userContext?.logo_url ? (
      <img
        src={getImageUrl(userContext.logo_url)}
        alt="Centre Logo"
        style={{ maxWidth: '100px', maxHeight: '76px', objectFit: 'contain' }}
      />
    ) : null
  );

  return (
    <div ref={innerRef} className="print-receipt-container">
      <style>
        {`
          .print-receipt-container {
            display: none;
          }

          @media print {
            @page {
              size: A4 portrait;
              margin: 0mm;
            }
            .no-print, #sidebar, .desk-nav, header, nav, .top-bar, .toast-container {
              display: none !important;
            }
            body, html, #root, #main, #content, .page {
              display: block !important;
              height: auto !important;
              overflow: visible !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #fff !important;
            }
            .page > div:not(.print-receipt-container) {
              display: none !important;
            }
            .print-receipt-container {
              display: block !important;
              width: 100%;
              max-width: 210mm;
              margin: 0 auto;
              padding: 10mm;
              box-sizing: border-box;
              background: #fff;
              color: #1f2937;
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              font-size: 12px;
              line-height: 1.4;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .bill-frame {
              border: 1.5px solid #1e293b;
              border-radius: 6px;
              overflow: hidden;
            }
            .bill-top-banner {
              background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
              color: #fff;
              text-align: center;
              padding: 5px 12px;
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 2.5px;
              text-transform: uppercase;
            }
            .bill-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 14px 16px 12px;
              border-bottom: 1.5px solid #1e293b;
              gap: 12px;
            }
            .bill-logo-slot {
              width: 105px;
              flex-shrink: 0;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .bill-centre-info {
              flex: 1;
              text-align: center;
            }
            .bill-centre-name {
              font-size: 21px;
              font-weight: 800;
              color: #991b1b;
              letter-spacing: 0.4px;
              text-transform: uppercase;
              margin: 0 0 2px;
            }
            .bill-centre-sub {
              font-size: 13px;
              font-weight: 700;
              color: #1e293b;
              margin: 0 0 4px;
              letter-spacing: 0.3px;
            }
            .bill-centre-address {
              max-width: 75%;
              margin: 0 auto 4px;
              font-size: 11px;
              color: #475569;
              word-wrap: break-word;
              overflow-wrap: break-word;
            }
            .bill-centre-meta {
              display: flex;
              flex-wrap: wrap;
              justify-content: center;
              gap: 6px 14px;
              font-size: 10.5px;
              color: #334155;
              font-weight: 600;
            }
            .bill-bank-strip {
              display: flex;
              justify-content: space-between;
              padding: 5px 16px;
              background: #f8fafc;
              border-bottom: 1px solid #cbd5e1;
              font-size: 11px;
              font-weight: 600;
              color: #334155;
            }
            .bill-party-grid {
              display: flex;
              border-bottom: 1.5px solid #1e293b;
            }
            .bill-party-left {
              width: 50%;
              padding: 10px 14px;
              border-right: 1px solid #cbd5e1;
              box-sizing: border-box;
              word-wrap: break-word;
              overflow-wrap: break-word;
            }
            .bill-party-right {
              width: 50%;
              padding: 10px 14px;
              box-sizing: border-box;
            }
            .bill-meta-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
              font-size: 11.5px;
            }
            .bill-meta-label {
              color: #64748b;
              font-weight: 600;
            }
            .bill-meta-val {
              color: #0f172a;
              font-weight: 700;
            }
            .bill-table {
              width: 100%;
              border-collapse: collapse;
              font-size: 11.5px;
            }
            .bill-table th {
              background: #f1f5f9;
              color: #1e293b;
              font-weight: 700;
              padding: 8px 6px;
              border-bottom: 1.5px solid #1e293b;
              border-right: 1px solid #cbd5e1;
              text-align: center;
              font-size: 10.5px;
              text-transform: uppercase;
            }
            .bill-table th:last-child,
            .bill-table td:last-child {
              border-right: none;
            }
            .bill-table td {
              padding: 8px 6px;
              border-bottom: 1px solid #e2e8f0;
              border-right: 1px solid #e2e8f0;
              vertical-align: top;
              text-align: center;
            }
            .bill-bottom-split {
              display: flex;
              border-top: 1.5px solid #1e293b;
              border-bottom: 1.5px solid #1e293b;
            }
            .bill-weight-box {
              width: 55%;
              padding: 12px 14px;
              border-right: 1px solid #cbd5e1;
              box-sizing: border-box;
            }
            .bill-weight-row {
              display: flex;
              justify-content: space-between;
              padding: 3px 0;
              font-size: 11.5px;
              border-bottom: 1px dashed #e2e8f0;
            }
            .bill-weight-row:last-child {
              border-bottom: none;
            }
            .bill-totals-box {
              width: 45%;
              padding: 10px 14px;
              background: #f8fafc;
              box-sizing: border-box;
            }
            .bill-total-row {
              display: flex;
              justify-content: space-between;
              padding: 3px 0;
              font-size: 11.5px;
              color: #334155;
            }
            .bill-grand-total {
              display: flex;
              justify-content: space-between;
              margin-top: 6px;
              padding-top: 6px;
              border-top: 1.5px solid #1e293b;
              font-size: 14px;
              font-weight: 800;
              color: #0f172a;
            }
            .bill-signatures {
              display: flex;
              justify-content: space-between;
              padding: 14px 16px 12px;
              min-height: 76px;
            }
            .bill-sig-left {
              width: 55%;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              font-size: 11px;
              color: #334155;
            }
            .bill-sig-right {
              width: 40%;
              display: flex;
              flex-direction: column;
              justify-content: flex-end;
              text-align: right;
              font-size: 11px;
              color: #1e293b;
            }
          }
        `}
      </style>

      <div className="bill-frame">
        <div className="bill-top-banner">Tax Invoice</div>

        {/* Header */}
        <div className="bill-header">
          <div className="bill-logo-slot">
            {bisPos === 'left' ? renderBisLogo() : renderCentreLogo()}
          </div>

          <div className="bill-centre-info">
            <h1 className="bill-centre-name">{centreName}</h1>
            <div className="bill-centre-sub">Assaying &amp; Hallmarking Center</div>
            {centreAddress && <div className="bill-centre-address">{centreAddress}</div>}
            <div className="bill-centre-meta">
              {centreGstin && <span>GSTIN: {centreGstin}</span>}
              {centreLicence && <span>BIS Lic: {centreLicence}</span>}
              {hasVal(invoice.sac_code) && <span>SAC: {invoice.sac_code}</span>}
              {centreMobile && <span>Ph: {centreMobile}</span>}
              {centreEmail && <span>Email: {centreEmail}</span>}
            </div>
          </div>

          <div className="bill-logo-slot">
            {bisPos === 'right' ? renderBisLogo() : (bisPos === 'left' ? renderCentreLogo() : null)}
          </div>
        </div>

        {/* Optional Bank Strip */}
        {(hasVal(invoice.bank_account_no) || hasVal(invoice.bank_ifsc)) && (
          <div className="bill-bank-strip">
            <span>{hasVal(invoice.bank_account_no) ? `Ac. No.: ${invoice.bank_account_no}` : ''}</span>
            <span>{hasVal(invoice.bank_ifsc) ? `IFSC: ${invoice.bank_ifsc}` : ''}</span>
          </div>
        )}

        {/* Party (Half Width) & Invoice/Receipt Meta */}
        <div className="bill-party-grid">
          <div className="bill-party-left">
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>M/S: </span>
              {invoice.customer_name || 'Walk-in Customer'}
            </div>
            {hasVal(invoice.customer_phone) && (
              <div style={{ fontSize: '11px', color: '#475569', marginBottom: '2px' }}>
                Ph: {invoice.customer_phone}
              </div>
            )}
            {hasVal(invoice.billing_address) && (
              <div style={{ fontSize: '11px', color: '#475569', marginBottom: '4px', whiteSpace: 'pre-line' }}>
                {invoice.billing_address}
              </div>
            )}
            {hasVal(invoice.customer_gstin) && (
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>
                GSTIN: {invoice.customer_gstin}
              </div>
            )}
          </div>

          <div className="bill-party-right">
            <div className="bill-meta-row">
              <span className="bill-meta-label">Invoice No.:</span>
              <span className="bill-meta-val">{invoice.invoice_number}</span>
            </div>
            <div className="bill-meta-row">
              <span className="bill-meta-label">Date:</span>
              <span className="bill-meta-val">{formatDate(invoice.invoice_date || invoice.created_at)}</span>
            </div>
            {hasVal(invoice.receipt_number) && (
              <div className="bill-meta-row">
                <span className="bill-meta-label">Receipt No.:</span>
                <span className="bill-meta-val">{invoice.receipt_number}</span>
              </div>
            )}
            {hasVal(invoice.receipt_date) && (
              <div className="bill-meta-row">
                <span className="bill-meta-label">Receipt Date:</span>
                <span className="bill-meta-val">{formatDate(invoice.receipt_date)}</span>
              </div>
            )}
            <div className="bill-meta-row">
              <span className="bill-meta-label">Payment / Status:</span>
              <span className="bill-meta-val">{invoice.sale_type || 'Cash'} ({invoice.status || 'Paid'})</span>
            </div>
          </div>
        </div>

        {/* Dynamic Item Table */}
        <table className="bill-table">
          <thead>
            <tr>
              <th style={{ width: '36px' }}>S.No</th>
              <th style={{ textAlign: 'left' }}>Description (Item)</th>
              {showDeclaredPurity && <th>H/M Purity</th>}
              {showCalculatedPurity && <th>Calc. Purity</th>}
              {showQtyReceived && <th>Qty. Receive</th>}
              {showQtyMelted && <th>Qty. Melted</th>}
              {showQtyRejected && <th>Qty. Reject</th>}
              {showQtyHallmarked && <th>Qty. H/M</th>}
              {showBillQty && <th>Qty</th>}
              <th style={{ textAlign: 'right' }}>Rate</th>
              {showDiscountCol && <th style={{ textAlign: 'right' }}>Disc.</th>}
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const rowBase = (parseFloat(item.quantity) || 0) * (parseFloat(item.price_per_unit) || 0);
              const rowDisc = parseFloat(item.discount_amt) || 0;
              const rowNet = rowBase - rowDisc;
              return (
                <tr key={item.id || idx}>
                  <td>{idx + 1}.</td>
                  <td style={{ textAlign: 'left', fontWeight: 600, color: '#0f172a' }}>{item.item_name}</td>
                  {showDeclaredPurity && <td>{item.declared_purity || '-'}</td>}
                  {showCalculatedPurity && <td>{item.calculated_purity || '-'}</td>}
                  {showQtyReceived && <td>{hasVal(item.qty_received) ? item.qty_received : '-'}</td>}
                  {showQtyMelted && <td>{hasVal(item.qty_melted) ? item.qty_melted : '-'}</td>}
                  {showQtyRejected && <td>{hasVal(item.qty_rejected) ? item.qty_rejected : '-'}</td>}
                  {showQtyHallmarked && <td>{hasVal(item.qty_hallmarked) ? item.qty_hallmarked : '-'}</td>}
                  {showBillQty && (
                    <td>
                      {parseFloat(item.quantity || 0)}
                      {item.unit && item.unit !== 'NONE' ? ` ${item.unit}` : ''}
                    </td>
                  )}
                  <td style={{ textAlign: 'right' }}>{formatMoney(item.price_per_unit)}</td>
                  {showDiscountCol && (
                    <td style={{ textAlign: 'right' }}>{rowDisc > 0 ? formatMoney(rowDisc) : '-'}</td>
                  )}
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    {formatMoney(rowNet > 0 ? rowNet : item.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Split Weight Summary & Totals */}
        <div className="bill-bottom-split">
          <div className="bill-weight-box">
            {weightRows.length > 0 && (
              <div style={{ marginBottom: hasVal(invoice.description) ? '10px' : 0 }}>
                {weightRows.map((r) => (
                  <div className="bill-weight-row" key={r.label}>
                    <span style={{ color: '#475569', fontWeight: 600 }}>{r.label}</span>
                    <span style={{ color: '#0f172a', fontWeight: 700 }}>{r.val}</span>
                  </div>
                ))}
              </div>
            )}
            {hasVal(invoice.description) && (
              <div style={{ fontSize: '11px', color: '#475569', fontStyle: 'italic' }}>
                <strong style={{ color: '#1e293b', fontStyle: 'normal' }}>Remarks: </strong>
                {invoice.description}
              </div>
            )}
          </div>

          <div className="bill-totals-box">
            <div className="bill-total-row">
              <span>Sub Total</span>
              <span style={{ fontWeight: 600 }}>{formatMoney(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="bill-total-row">
                <span>Discount</span>
                <span>- {formatMoney(discount)}</span>
              </div>
            )}
            {sgst > 0 && (
              <div className="bill-total-row">
                <span>SGST{sgstPct > 0 ? ` @ ${sgstPct}%` : ''}</span>
                <span>{formatMoney(sgst)}</span>
              </div>
            )}
            {cgst > 0 && (
              <div className="bill-total-row">
                <span>CGST{cgstPct > 0 ? ` @ ${cgstPct}%` : ''}</span>
                <span>{formatMoney(cgst)}</span>
              </div>
            )}
            {igst > 0 && (
              <div className="bill-total-row">
                <span>IGST{igstPct > 0 ? ` @ ${igstPct}%` : ''}</span>
                <span>{formatMoney(igst)}</span>
              </div>
            )}
            {sgst === 0 && cgst === 0 && igst === 0 && totalTax > 0 && (
              <div className="bill-total-row">
                <span>Tax (GST)</span>
                <span>{formatMoney(totalTax)}</span>
              </div>
            )}
            {incidental !== 0 && (
              <div className="bill-total-row">
                <span>Incidental Charges</span>
                <span>{formatMoney(incidental)}</span>
              </div>
            )}
            {roundOff !== 0 && (
              <div className="bill-total-row">
                <span>Round Off</span>
                <span>{roundOff > 0 ? `+${roundOff.toFixed(2)}` : roundOff.toFixed(2)}</span>
              </div>
            )}
            <div className="bill-grand-total">
              <span>Grand Total</span>
              <span>{formatMoney(grandTotal)}</span>
            </div>
            {(paidAmt > 0 || pendingAmt > 0) && (
              <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px dashed #cbd5e1', fontSize: '11px' }}>
                <div className="bill-total-row">
                  <span>Amount Paid</span>
                  <span style={{ fontWeight: 600 }}>{formatMoney(paidAmt)}</span>
                </div>
                {pendingAmt > 0 && (
                  <div className="bill-total-row" style={{ color: '#be123c', fontWeight: 700 }}>
                    <span>Balance Due</span>
                    <span>{formatMoney(pendingAmt)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Declaration & Signatures */}
        <div className="bill-signatures">
          <div className="bill-sig-left">
            <div style={{ fontStyle: 'italic' }}>
              Received the precious metal/jewellery in satisfactory conditions.
            </div>
            <div style={{ fontWeight: 700, letterSpacing: '0.4px', marginTop: '28px' }}>
              CUSTOMER SIGNATURE
            </div>
          </div>
          <div className="bill-sig-right">
            <div style={{ fontWeight: 700, letterSpacing: '0.4px' }}>AUTHORISED SIGNATORY</div>
            <div style={{ fontSize: '10.5px', color: '#475569', marginTop: '2px', textTransform: 'uppercase' }}>
              {centreName}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
