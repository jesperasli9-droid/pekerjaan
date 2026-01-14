import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'

export default class CalendarController {
  public async show({ request, view }: HttpContext) {
    const roomId = request.input('room_id')
    const viewType = request.input('view', 'mingguan')
    const dateParam = request.input('date')

    // Ambil data rooms dari database
    const rooms = await db.from('rooms').select('*')

    // Base data
    const data: any = {
      rooms: rooms,
      selectedRoomId: roomId ? parseInt(roomId) : null,
      viewType: viewType,
    }

    if (roomId) {
      const currentDate = dateParam ? DateTime.fromISO(dateParam) : DateTime.now()

      let startDate: string
      let endDate: string

      // Generate days data based on view type
      if (viewType === 'harian') {
        startDate = currentDate.toISODate()!
        endDate = currentDate.toISODate()!

        data.daysHeader = [`${currentDate.toFormat('ccc')} ${currentDate.toFormat('d/M')}`]
        data.daysData = [{ date: currentDate.toISODate(), day: currentDate.toFormat('ccc') }]
        data.dateRange = currentDate.toFormat('dd/MM/yyyy')
        data.prevDate = currentDate.minus({ days: 1 }).toISODate()
        data.nextDate = currentDate.plus({ days: 1 }).toISODate()
      } else if (viewType === 'mingguan') {
        const startOfWeek = currentDate.startOf('week')
        const endOfWeek = startOfWeek.plus({ days: 6 })

        startDate = startOfWeek.toISODate()!
        endDate = endOfWeek.toISODate()!

        data.daysHeader = []
        data.daysData = []

        for (let i = 0; i < 7; i++) {
          const day = startOfWeek.plus({ days: i })
          data.daysHeader.push(`${day.toFormat('ccc')} ${day.toFormat('d/M')}`)
          data.daysData.push({
            date: day.toISODate(),
            day: day.toFormat('ccc')
          })
        }

        data.dateRange = `${startOfWeek.toFormat('dd/MM/yyyy')} - ${endOfWeek.toFormat('dd/MM/yyyy')}`
        data.prevDate = startOfWeek.minus({ weeks: 1 }).toISODate()
        data.nextDate = startOfWeek.plus({ weeks: 1 }).toISODate()
      } else { // bulanan
        const startOfMonth = currentDate.startOf('month')
        const endOfFirstWeek = startOfMonth.plus({ days: 6 })

        startDate = startOfMonth.toISODate()!
        endDate = endOfFirstWeek.toISODate()!

        data.daysHeader = []
        data.daysData = []

        // Show first 7 days of month
        for (let i = 0; i < 7; i++) {
          const day = startOfMonth.plus({ days: i })
          data.daysHeader.push(`${day.toFormat('ccc')} ${day.toFormat('d/M')}`)
          data.daysData.push({
            date: day.toISODate(),
            day: day.toFormat('ccc')
          })
        }

        data.dateRange = currentDate.toFormat('MMMM yyyy')
        data.prevDate = startOfMonth.minus({ months: 1 }).toISODate()
        data.nextDate = startOfMonth.plus({ months: 1 }).toISODate()
      }

      // Ambil bookings dari database berdasarkan room_id dan range tanggal
      const bookings = await db
        .from('room_bookings')
        .where('room_id', parseInt(roomId))
        .whereBetween('booking_date', [startDate, endDate])
        .select('*')

      // Process bookings jadi struktur yang mudah diakses di template
      // Format: { "2026-01-14_07:30": {...booking data...} }
      const bookingsByDateTime: Record<string, any> = {}

      bookings.forEach((booking: any) => {
        // Ambil jam dari start_time (format: "07:30:00" atau "07:30")
        const timeOnly = booking.start_time.substring(0, 5) // "07:30"
        const dateKey = `${booking.booking_date}_${timeOnly}`
        bookingsByDateTime[dateKey] = booking
      })

      data.bookings = bookings
      data.bookingsByDateTime = bookingsByDateTime
      data.activeRoom = rooms.find((r: any) => r.id === parseInt(roomId))
    }

    return view.render('user/calender', data)
  }
}
