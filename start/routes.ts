import router from '@adonisjs/core/services/router'
import User from '#models/user'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
// Ensure User model has username, email, and password columns defined
// Pastikan nama import sesuai dengan nama file di folder app/controllers
const BookingController = () => import('../app/Controllers/booking_controller.js')

router.get('/', async ({ view }) => {
  return view.render('landing')
})

router.get('/setup-admin', async () => {
  const admin = new User()
  admin.username = 'admin'
  admin.email = 'admin@roombook.com'
  admin.password = 'admin123' // Password ini akan otomatis di-hash oleh Adonis
  await admin.save()
  return 'Admin pertama berhasil dibuat! Silakan coba login di /login'
})

router.get('/bookings/create', async ({ view }) => {
  return view.render('user/auth/booking')
})




router.get('/calendar', async ({ view, request }) => {
  // Ambil data 4 ruangan utama
  const rooms = await db.from('rooms').select('*').limit(4)
  const selectedRoomId = request.input('room_id')
  const viewType = request.input('view', 'mingguan')
  const dateParam = request.input('date')

  // Base data
  const data: any = {
    rooms: rooms,
    selectedRoomId: selectedRoomId ? parseInt(selectedRoomId) : null,
    viewType: viewType,
    timeSlots: [
      '06:00 - 08:00', '08:00 - 10:00', '10:00 - 12:00', '12:00 - 14:00','15.30'
    ]
  }

  let bookings = []
  if (selectedRoomId) {
    const currentDate = dateParam ? DateTime.fromISO(dateParam) : DateTime.now()

    // JOIN antara room_bookings dan rooms
    bookings = await db.from('room_bookings')
      .join('rooms', 'room_bookings.room_id', 'rooms.id')
      .where('room_bookings.room_id', selectedRoomId)
      .where('room_bookings.status', 'TERIMA')
      .select('room_bookings.*', 'rooms.name as room_name')

    data.bookings = bookings.map(b => ({
      ...b,
      date: b.booking_date, // Sesuaikan dengan nama kolom di database
      timeSlot: `${b.start_time} - ${b.end_time}` // Format waktu
    }))

    // Generate days data based on view type
    if (viewType === 'harian') {
      data.daysHeader = [`${currentDate.toFormat('ccc')} ${currentDate.toFormat('d/M')}`]
      data.daysData = [{ date: currentDate.toISODate(), day: currentDate.toFormat('ccc') }]
      data.dateRange = currentDate.toFormat('dd/MM/yyyy')
      data.prevDate = currentDate.minus({ days: 1 }).toISODate()
      data.nextDate = currentDate.plus({ days: 1 }).toISODate()
    } else if (viewType === 'mingguan') {
      const startOfWeek = currentDate.startOf('week')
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

      data.dateRange = `${startOfWeek.toFormat('dd/MM/yyyy')} - ${startOfWeek.plus({ days: 6 }).toFormat('dd/MM/yyyy')}`
      data.prevDate = startOfWeek.minus({ weeks: 1 }).toISODate()
      data.nextDate = startOfWeek.plus({ weeks: 1 }).toISODate()
    } else { // bulanan
      const startOfMonth = currentDate.startOf('month')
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

      data.dateRange = currentDate.toFormat('MM/yyyy')
      data.prevDate = startOfMonth.minus({ months: 1 }).toISODate()
      data.nextDate = startOfMonth.plus({ months: 1 }).toISODate()
    }

    data.activeRoom = rooms.find(r => r.id === parseInt(selectedRoomId))
  }

  return view.render('user/auth/calender', data)
})

router.post('/bookings', [BookingController, 'store'])

router.get('/bookings_success', async ({ view }) => {
  return view.render('booking_success')
})

router.get('/register', async ({ view }) => {
  return view.render('user/register')
})

router.post('/register', async ({ request, response }) => {
  const data = request.only(['nip', 'username', 'email', 'password'])

  const user = new User()
  user.nip = data.nip
  user.username = data.username
  user.email = data.email
  user.password = data.password

  await user.save()

  return response.redirect('/login-user')
}).as('register.store')

router.get('/login', async ({ view }) => {
  return view.render('admin/login')
}).as('login.show')

router.post('/login', async ({ response }) => {
  return response.redirect('/admin/dashboard')
}).as('login.store')

router.post('/logout', async ({ auth, response }) => {
  await auth.use('web').logout()
  return response.redirect('/login')
})

router.get('/pengguna', async ({ view }) => {
  return view.render('user/auth/login')
})
router.get('/login-admin', async ({ view }) => {
  return view.render('admin/dashboard')
})

router.get('/admin/dashboard', async ({ view }) => {

  const bookings = await db.from('room_bookings').select('*').orderBy('created_at', 'desc')

  return view.render('admin/dashboard', { bookings })
})




router.post('/admin/bookings/:id/status', [BookingController, 'updateStatus'])
router.post('/admin/bookings/:id/delete', [BookingController, 'destroy'])
