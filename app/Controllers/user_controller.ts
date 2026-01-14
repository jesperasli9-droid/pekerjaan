// Pastikan path import mengarah ke models/user
import User from 'App/Models/user'

export default class UserController {
  public async register({ request, response }) {
    // Ambil data dari form register.edge
    const data = request.only(['nip', 'username', 'email', 'password'])

    try {
      // Simpan ke tabel users melalui model User
      await User.create(data)

      // Redirect ke halaman login setelah sukses
      return response.redirect('/pengguna')
    } catch (error) {
      console.error(error)
      return response.internalServerError('Gagal daftar: ' + error.message)
    }
  }
}
