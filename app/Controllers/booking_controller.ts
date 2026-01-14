import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class BookingController {
public async updateStatus({ params, request, response }: HttpContext) {
    const status = request.input('status')

    await db.from('room_bookings')
      .where('id', params.id)
      .update({ status: status })

    return response.redirect().back()
  }
  public async destroy({ params, response }: HttpContext) {
    // Menghapus data berdasarkan ID dari tabel room_bookings
    await db.from('room_bookings').where('id', params.id).delete()

    // Kembali ke halaman dashboard setelah berhasil menghapus
    return response.redirect().back()
  }
  async store({ request, response }: HttpContext) {
    const data = request.only([
      'room_id',
      'guest_name',
      'guest_email',
      'guest_phone',
      'booking_date',
      'start_time',
      'end_time',
      'purpose',
    ])

    // 1. Konversi room_id ke Number agar tidak error Foreign Key
    const roomId = Number(data.room_id)

    // 2. Cek apakah Ruangan tersebut memang ada di tabel rooms
    const roomExists = await db.from('rooms').where('id', roomId).first()
    if (!roomExists) {
      return response.notFound({ message: 'Ruangan tidak ditemukan' })
    }

    // 3. Cek bentrok jadwal
    const conflict = await db
      .from('room_bookings')
      .where('room_id', roomId)
      .where('booking_date', data.booking_date)
      .where((q) => {
        q.where('start_time', '<', data.end_time)
         .andWhere('end_time', '>', data.start_time)
      })
      .first()

    if (conflict) {
      return response.badRequest({ message: 'Jadwal sudah terisi oleh ' + conflict.guest_name })
    }

    // 4. Insert data dengan room_id yang sudah dikonversi
    await db.table('room_bookings').insert({
      ...data,
      room_id: roomId, // Gunakan hasil konversi Number
      status: 'pending',
      created_at: new Date(),
      updated_at: new Date()
    })

    return response.ok({ message: 'Berhasil booking ruangan' })
  }
}
