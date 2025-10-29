import PDFDocument from 'pdfkit';

// Generate a simple boarding-pass-like PDF and return a Buffer
export async function generateBoardingPassPDF({ reservation, flights = [], passengers = [] } = {}) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 36 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Header
      doc.fontSize(14).fillColor('#c92b2b').font('Helvetica-Bold');
      doc.text('BOARDING PASS', { align: 'center' });
      doc.moveDown(0.5);

      // Reservation summary
      doc.fillColor('#111').fontSize(10).font('Helvetica');
      doc.text(`Reservation: ${reservation?.code || reservation?.id || '-'} `, { continued: true });
      doc.text(`  Date: ${(reservation?.created_at) ? new Date(reservation.created_at).toLocaleString() : '-'}`, { align: 'right' });
      doc.moveDown(0.5);

      // Passengers
      if (passengers && passengers.length) {
        doc.font('Helvetica-Bold').text('Passengers:', { underline: true });
        doc.moveDown(0.2);
        doc.font('Helvetica');
        passengers.forEach((p, idx) => {
          doc.text(`${idx + 1}. ${p.first_name || ''} ${p.last_name || ''}`);
        });
        doc.moveDown(0.5);
      }

      // Flights table (simple)
      if (flights && flights.length) {
        doc.font('Helvetica-Bold').text('Flights:', { underline: true });
        doc.moveDown(0.2);
        doc.font('Helvetica');
        flights.forEach((f) => {
          doc.text(`Flight: ${f.airline_code || f.airline || ''} ${f.flight_no || ''}  From: ${f.origin_code || ''}  To: ${f.dest_code || ''}`);
          if (f.dep_ts) doc.text(`Departure: ${f.dep_ts}   Arrival: ${f.arr_ts || ''}`);
          doc.moveDown(0.2);
        });
        doc.moveDown(0.5);
      }

      // Reservation items
      if (reservation?.items && reservation.items.length) {
        doc.font('Helvetica-Bold').text('Seats:', { underline: true });
        doc.font('Helvetica');
        reservation.items.forEach((it, i) => {
          doc.text(`- Seat ${it.seat_no} (Flight id ${it.flight_id})  Fare: ${it.fare}`);
        });
        doc.moveDown(0.5);
      }

      // Simple barcode-like area
      doc.moveDown(1);
      const x = doc.x;
      const y = doc.y;
      doc.rect(x, y, 200, 30).fill('#222');
      // leave as dark rectangle — actual barcode generation can be added later

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
