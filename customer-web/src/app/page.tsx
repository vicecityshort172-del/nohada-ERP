'use client';

import React, { useState } from 'react';
import { Ship, ShieldCheck, Truck, FileCheck2, Search, Send, Phone, MapPin, CheckCircle2, Upload } from 'lucide-react';

const CHECKLIST_DOCS = [
  { code: 'DOC_INV', name: '1. Commercial Invoice' },
  { code: 'DOC_PKG', name: '2. Packing List' },
  { code: 'DOC_BOL', name: '3. Bill of Lading (B/L)' },
  { code: 'DOC_FX', name: '4. Bank Permit / FX Approval' },
  { code: 'DOC_COO', name: '5. Certificate of Origin' },
  { code: 'DOC_DEC', name: '6. Customs Duty & Tax Declaration' },
  { code: 'DOC_TIN', name: '7. TIN & Business License Copy' },
  { code: 'DOC_INS', name: '8. Insurance Certificate' },
  { code: 'DOC_QUAL', name: '9. Quality / Inspection Cert (ECA)' },
  { code: 'DOC_AUTH', name: '10. Authorization & Support Letter' }
];

interface TrackResponse {
  found: boolean;
  trackingId?: string;
  blNumber?: string;
  containerNo?: string;
  originEn?: string;
  destinationEn?: string;
  lastUpdateEn?: string;
  lastUpdateAm?: string;
  docsVerified?: number;
}

export default function CustomerWebsitePage() {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [cargoType, setCargoType] = useState('Customs Clearing & Djibouti Transit');
  const [blNumber, setBlNumber] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, { code: string; fileName: string; fileUrl: string }>>({});
  const [bookingRef, setBookingRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [trackQuery, setTrackQuery] = useState('');
  const [trackResult, setTrackResult] = useState<TrackResponse | null>(null);
  const [trackError, setTrackError] = useState('');

  const handleDocUpload = (code: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const url = String(e.target?.result || '');
      setUploadedDocs((prev) => ({
        ...prev,
        [code]: { code, fileName: file.name, fileUrl: url }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/reception', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          companyName,
          phone,
          address,
          cargoType,
          blNumber,
          source: 'CLIENT_PORTAL',
          uploadedDocs: Object.values(uploadedDocs)
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBookingRef(data.entry?.bookingRef || data.entry?.id || 'BOOKED');
        setFullName('');
        setCompanyName('');
        setPhone('');
        setAddress('');
        setBlNumber('');
        setUploadedDocs({});
      } else {
        alert(data.error || 'Failed to submit booking');
      }
    } catch {
      alert('Network error submitting reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackQuery.trim()) return;
    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(trackQuery.trim())}`);
      const data = (await res.json()) as TrackResponse;
      if (res.ok && data.found) {
        setTrackResult(data);
      } else {
        setTrackError('No active shipment found for that File Ref, B/L, Container, or Phone.');
      }
    } catch {
      setTrackError('Unable to check shipment status right now.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F2C59]">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/nohada-logo.png" alt="Nohada Trading PLC" className="w-10 h-10 rounded-xl object-contain border border-slate-200 bg-white p-0.5" />
            <div>
              <div className="font-extrabold text-sm sm:text-base tracking-tight">ኖሃዳ ትሬዲንግ ኃ/የተ/የግ/ማ | NOHADA TRADING PLC</div>
              <div className="text-[11px] text-slate-500">Customs Clearing &amp; Freight Forwarding</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-700">
            <a href="#services" className="hover:text-[#c68a00]">Services</a>
            <a href="#track" className="hover:text-[#c68a00]">Track Shipment</a>
            <a href="#book" className="hover:text-[#c68a00]">10-Doc Booking</a>
          </nav>
          <a href="/Login" className="px-4 py-2 rounded-lg bg-[#0F2C59] hover:bg-slate-900 text-white text-xs font-bold transition">
            Staff ERP Login
          </a>
        </div>
      </header>

      <section className="bg-gradient-to-br from-[#0F2C59] via-[#133870] to-[#0F2C59] text-white py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#c68a00]/20 border border-[#c68a00]/50 text-amber-300 text-xs font-bold">
              Djibouti ➔ Mojo • Adama • Kality • Dewele
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
              Fast, Transparent Customs Clearing &amp; Freight Logistics
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
              Nohada Trading PLC handles Djibouti port clearance, eCMS declarations, bank CPO guarantees, and inland container transport with real-time File Ref tracking.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="#book" className="px-6 py-3 rounded-xl bg-[#c68a00] hover:bg-[#a87400] text-white text-sm font-bold shadow-sm transition">
                Book Online Clearance
              </a>
              <a href="#track" className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-bold transition">
                Track Your Container
              </a>
            </div>
          </div>

          <div id="track" className="lg:col-span-5 bg-white text-[#0F2C59] rounded-2xl p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-extrabold">Live Shipment Status</h2>
            <p className="text-xs text-slate-500">Enter your Nohada File Ref No. (e.g. ABM00240/26), B/L, Container, or Phone</p>
            <form onSubmit={handleTrack} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="File Ref No., B/L, or Phone..."
                  className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-xs font-semibold"
                />
              </div>
              <button type="submit" className="px-4 py-2.5 rounded-lg bg-[#c68a00] hover:bg-[#a87400] text-white text-xs font-bold cursor-pointer">
                Track
              </button>
            </form>
            {trackResult && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                <div className="font-bold text-emerald-900">Ref: {trackResult.trackingId} (B/L: {trackResult.blNumber})</div>
                <div className="text-emerald-800">
                  Route: <strong>{trackResult.originEn}</strong> → <strong>{trackResult.destinationEn}</strong>
                </div>
                <div className="text-emerald-700">{trackResult.lastUpdateEn}</div>
                <div className="text-[11px] font-bold text-emerald-900">Verified Docs: {trackResult.docsVerified || 0} / 10</div>
              </div>
            )}
            {trackError && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{trackError}</div>}
          </div>
        </div>
      </section>

      <section id="services" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Our Core Logistics Services</h2>
          <p className="text-xs sm:text-sm text-slate-500">End-to-end import/export clearing from Djibouti Port to Ethiopian Dry Ports</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Ship, title: 'Djibouti Transit & Port', desc: 'Fast port documentation, demurrage protection, and Djibouti agent coordination.' },
            { icon: FileCheck2, title: 'eCMS Customs Clearing', desc: 'Accurate HS classification, declaration assessment & fast customs release.' },
            { icon: ShieldCheck, title: 'Bank CPO Guarantees', desc: 'Transparent container guarantee handling across BOA, CBE, Awash & Abukii.' },
            { icon: Truck, title: 'Inland Fleet Transport', desc: 'Reliable container haulage from Djibouti to Mojo, Adama, Kality & Dewele.' }
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#fef9ec] border border-amber-200 text-[#c68a00] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="book" className="bg-slate-50 border-t border-slate-200 py-14 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold">Online Clearance &amp; 10-Point Checklist Booking</h2>
            <p className="text-xs text-slate-500 mt-1">Submit your shipment details and attach your available customs documents for immediate review.</p>
          </div>

          {bookingRef && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Reservation submitted successfully! Reference: <strong>{bookingRef}</strong>
              </span>
            </div>
          )}

          <form onSubmit={handleBooking} className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Full Name *</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5" />
              </div>
              <div>
                <label className="block font-bold mb-1">Company Name</label>
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5" />
              </div>
              <div>
                <label className="block font-bold mb-1">Phone Number *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5" />
              </div>
              <div>
                <label className="block font-bold mb-1">Address *</label>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5" />
              </div>
              <div>
                <label className="block font-bold mb-1">Service / Cargo Type</label>
                <input value={cargoType} onChange={(e) => setCargoType(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5" />
              </div>
              <div>
                <label className="block font-bold mb-1">B/L Number (Optional)</label>
                <input value={blNumber} onChange={(e) => setBlNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2.5 font-mono" />
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Attach Available 10-Point Customs Checklist Documents (PDF, PNG, JPG)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHECKLIST_DOCS.map((doc) => {
                  const uploaded = uploadedDocs[doc.code];
                  return (
                    <label
                      key={doc.code}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border cursor-pointer ${
                        uploaded ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[11px] truncate">{doc.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {uploaded ? `Attached: ${uploaded.fileName}` : 'Click to attach'}
                        </div>
                      </div>
                      <Upload className="w-3.5 h-3.5 shrink-0 text-[#c68a00]" />
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        className="hidden"
                        onChange={(e) => handleDocUpload(doc.code, e.target.files?.[0])}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-[#c68a00] hover:bg-[#a87400] text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Online Reservation'}</span>
            </button>
          </form>
        </div>
      </section>

      <footer className="mt-auto bg-[#0F2C59] text-slate-300 py-8 px-4 sm:px-6 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#c68a00]" /> Mercato Ras Sosa #304, Addis Ababa
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#c68a00]" /> +251 911 52 53 17
            </span>
          </div>
          <div>© 2026 Nohada Trading PLC • Powered by Mycon Tech Solution</div>
        </div>
      </footer>
    </div>
  );
}
