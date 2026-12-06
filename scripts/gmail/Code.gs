// gmail sorter for you@example.com
// every 15 minutes it sends new job emails to resumefit and golfnow deals to the dashboard,
// and remembers each message it sent so nothing goes twice. setup steps are in SETUP.md

// how far back the first run looks
var FIRST_RUN_DAYS = 3
// mail that's never about a job, so it's skipped without sending anywhere
var SKIP_FROM = /(noreply@github\.com|no-reply@accounts\.google\.com|@canvaslms\.com|@instructure\.com)/i

// reads a script property, set them under Project Settings > Script properties
function prop_(name) {
  var value = PropertiesService.getScriptProperties().getProperty(name)
  if (!value) throw new Error('Missing script property ' + name)
  return value
}

// reads a script property that can be left out, null when it isn't set
function maybeProp_(name) {
  return PropertiesService.getScriptProperties().getProperty(name) || null
}

// run this once by hand, it adds the 15 minute timer
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t) })
  ScriptApp.newTrigger('sortInbox').timeBased().everyMinutes(15).create()
}

// true for golfnow and teeoff deal emails
function isGolf_(from, subject) {
  // only the real sender address counts, a display name or subject line can say anything
  var addr = ((from.match(/<([^>]+)>/) || [null, from])[1] || '').trim().toLowerCase()
  return /@([a-z0-9-]+\.)*(golfnow|teeoff)\.com$/.test(addr)
}

// sends one email somewhere as json with a bearer secret, true when it was accepted
function post_(url, secret, payload) {
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + secret },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  })
  var code = res.getResponseCode()
  if (code >= 300) console.warn('sending failed ' + code + ' ' + url)
  return code < 300
}

// message ids already sent, kept in script properties so a reply in an old thread still gets sent
function sentIds_() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('SENT_IDS') || '[]')
  } catch (e) {
    return []
  }
}
// keeps the newest 400 ids, which fits under the property size limit
function saveSentIds_(ids) {
  PropertiesService.getScriptProperties().setProperty('SENT_IDS', JSON.stringify(ids.slice(-400)))
}

// the main job: every inbox message from the last few days that hasn't been sent yet
function sortInbox() {
  var sent = sentIds_()
  var seen = {}
  sent.forEach(function (id) { seen[id] = true })
  var threads = GmailApp.search('in:inbox newer_than:' + FIRST_RUN_DAYS + 'd', 0, 100)

  threads.forEach(function (thread) {
    thread.getMessages().forEach(function (msg) {
      var id = msg.getId()
      if (seen[id]) return
      var from = msg.getFrom()
      // never about a job, so it's marked done without sending
      if (SKIP_FROM.test(from)) {
        sent.push(id)
        seen[id] = true
        return
      }
      var payload = {
        messageId: id,
        from: from,
        subject: msg.getSubject(),
        body: msg.getPlainBody().slice(0, 20000),
        receivedAt: msg.getDate().toISOString(),
      }
      // golf deals go to the dashboard, everything else to resumefit
      var golf = isGolf_(from, payload.subject)
      var url = golf ? maybeProp_('DASHBOARD_INGEST_URL') : prop_('RESUMEFIT_INGEST_URL')
      var secret = golf ? maybeProp_('EMAIL_INGEST_SECRET') : prop_('RESUMEFIT_EMAIL_TOKEN')
      // the golf side is optional, its emails wait until those two properties are set
      if (!url || !secret) return
      var ok = post_(url, secret, payload)
      // a message that failed is tried again on the next run
      if (ok) {
        sent.push(id)
        seen[id] = true
      }
    })
  })
  saveSentIds_(sent)
}
